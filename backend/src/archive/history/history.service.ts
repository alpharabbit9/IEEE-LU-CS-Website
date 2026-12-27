import { isDeepStrictEqual } from 'node:util';
import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../../common/database/prisma.service.js';
import { fromDateText, toDateText } from '../../common/dates.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { StorageService } from '../../storage/storage.service.js';
import {
  type AdminEntryDto,
  type AdminEntryListDto,
  type CreateEntryDto,
  type EntriesQueryDto,
  LINK_KINDS,
  type UpdateEntryDto,
} from './dto/history.dto.js';
import {
  type EntryRecord,
  entrySnapshot,
  LINK_FIELDS,
  linkedRecords,
  RECORD,
} from './entry-record.js';
import { HistoryLinksService } from './history-links.service.js';

type Tx = Prisma.TransactionClient;

export const MAX_ENTRY_IMAGE_BYTES = 5 * 1024 * 1024;

const notFound = () =>
  new NotFoundException('This entry does not exist or was removed.');

/** The timeline in the dashboard (HIS-04). Access is checked by the controller's guards. */
@Injectable()
export class HistoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly links: HistoryLinksService,
    private readonly storage: StorageService,
    private readonly clock: Clock,
  ) {}

  async list(query: EntriesQueryDto): Promise<AdminEntryListDto> {
    const { page, pageSize, search } = query;
    const direction = query.sort === 'oldest' ? 'asc' : 'desc';
    const contains = { contains: search, mode: 'insensitive' } as const;
    const where: Prisma.HistoryEntryWhereInput = {
      deletedAt: query.removed ? { not: null } : null,
      ...(search && {
        OR: [
          { title: contains },
          { description: contains },
          ...(/^\d{4}$/.test(search) ? [{ year: Number(search) }] : []),
        ],
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.historyEntry.findMany({
        where,
        include: RECORD,
        orderBy: [
          { entryDate: direction },
          { createdAt: direction },
          { id: direction },
        ],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.historyEntry.count({ where }),
    ]);
    return { items: await this.toAdmin(rows), total, page, pageSize };
  }

  async create(
    principal: Principal,
    dto: CreateEntryDto,
  ): Promise<AdminEntryDto> {
    await this.assertLinks(dto, null);
    const row = await this.transaction(async (tx) => {
      const created = await tx.historyEntry.create({
        data: { ...dto, ...dated(dto.entryDate) },
        include: RECORD,
      });
      await this.record(tx, principal, AuditAction.CREATE, created, {
        after: entrySnapshot(created),
      });
      return created;
    });
    return this.one(row);
  }

  update(
    principal: Principal,
    id: string,
    dto: UpdateEntryDto,
  ): Promise<AdminEntryDto> {
    return this.change(principal, id, async (tx, before) => {
      await this.assertLinks(dto, before);
      const { entryDate, ...rest } = dto;
      return { ...rest, ...(entryDate && dated(entryDate)) };
    });
  }

  /** The file goes up first; if saving the address fails, it is taken back. */
  async setImage(
    principal: Principal,
    id: string,
    file: Buffer,
  ): Promise<AdminEntryDto> {
    const row = await this.prisma.historyEntry.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!row) throw notFound();
    const { url } = await this.storage.uploadImage(
      'history',
      file,
      MAX_ENTRY_IMAGE_BYTES,
    );
    try {
      return await this.replaceImage(principal, id, url);
    } catch (error) {
      await this.storage.deleteByUrl(url);
      throw error;
    }
  }

  removeImage(principal: Principal, id: string): Promise<AdminEntryDto> {
    return this.replaceImage(principal, id, null);
  }

  /** Off the timeline; nothing is destroyed (ADM-05). */
  async remove(principal: Principal, id: string): Promise<void> {
    await this.change(
      principal,
      id,
      () => Promise.resolve({ deletedAt: this.clock.now() }),
      AuditAction.DELETE,
    );
  }

  async restore(principal: Principal, id: string): Promise<AdminEntryDto> {
    const row = await this.transaction(async (tx) => {
      const before = await lock(tx, id);
      if (!before.deletedAt) return before;
      const after = await tx.historyEntry.update({
        where: { id },
        data: { deletedAt: null },
        include: RECORD,
      });
      await this.record(tx, principal, AuditAction.RESTORE, after);
      return after;
    });
    return this.one(row);
  }

  private async replaceImage(
    principal: Principal,
    id: string,
    imageUrl: string | null,
  ): Promise<AdminEntryDto> {
    let previous: string | null = null;
    const saved = await this.change(principal, id, (_tx, before) => {
      previous = before.imageUrl;
      return Promise.resolve({ imageUrl });
    });
    if (previous) await this.storage.deleteByUrl(previous);
    return saved;
  }

  /** Only what is new is checked, so an entry stays editable after a record was archived. */
  private async assertLinks(
    dto: UpdateEntryDto,
    before: EntryRecord | null,
  ): Promise<void> {
    for (const kind of LINK_KINDS) {
      const field = LINK_FIELDS[kind];
      const id = dto[field];
      if (!id || id === before?.[field]) continue;
      if (!(await this.links.exists(kind, id))) {
        throw invalidField(field, 'Choose something that is still published.');
      }
    }
  }

  private async change(
    principal: Principal,
    id: string,
    work: (
      tx: Tx,
      before: EntryRecord,
    ) => Promise<Prisma.HistoryEntryUncheckedUpdateInput>,
    action: AuditAction = AuditAction.UPDATE,
  ): Promise<AdminEntryDto> {
    const row = await this.transaction(async (tx) => {
      const before = await lock(tx, id);
      if (before.deletedAt) throw notFound();
      const after = await tx.historyEntry.update({
        where: { id },
        data: await work(tx, before),
        include: RECORD,
      });
      const [old, now] = [entrySnapshot(before), entrySnapshot(after)];
      if (action !== AuditAction.UPDATE) {
        await this.record(tx, principal, action, after);
      } else if (!isDeepStrictEqual(old, now)) {
        await this.record(tx, principal, action, after, {
          before: old,
          after: now,
        });
      }
      return after;
    });
    return this.one(row);
  }

  private async one(row: EntryRecord): Promise<AdminEntryDto> {
    return (await this.toAdmin([row]))[0];
  }

  private async toAdmin(rows: EntryRecord[]): Promise<AdminEntryDto[]> {
    const { records } = await this.links.public(rows);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      entryDate: toDateText(row.entryDate)!,
      imageUrl: row.imageUrl,
      deletedAt: row.deletedAt?.toISOString() ?? null,
      links: linkedRecords(row).map((link) => ({
        ...link,
        isPublic: records[link.kind].has(link.id),
      })),
    }));
  }

  private transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work, {
      timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS,
    });
  }

  private record(
    tx: Tx,
    principal: Principal,
    action: AuditAction,
    entry: EntryRecord,
    { before, after }: { before?: object; after?: object } = {},
  ): Promise<void> {
    return this.audit.record(
      {
        actor: { userId: principal.userId },
        action,
        entityType: AuditEntityType.HISTORY_ENTRY,
        entityId: entry.id,
        ...(before && { before: before as Prisma.InputJsonObject }),
        after: { ...after, subject: entry.title },
      },
      tx,
    );
  }
}

const dated = (entryDate: string) => ({
  entryDate: fromDateText(entryDate),
  year: Number(entryDate.slice(0, 4)),
});

/** The entry, removed or not, held until the transaction ends. */
async function lock(tx: Tx, id: string): Promise<EntryRecord> {
  const rows = await tx.$queryRaw<
    unknown[]
  >`SELECT id FROM history_entries WHERE id = ${id}::uuid FOR UPDATE`;
  if (rows.length === 0) throw notFound();
  return tx.historyEntry.findUniqueOrThrow({ where: { id }, include: RECORD });
}
