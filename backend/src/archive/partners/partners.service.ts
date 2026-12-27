import { isDeepStrictEqual } from 'node:util';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ScopeService } from '../../access-control/scope.service.js';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import type { Principal } from '../../auth/principal.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../../common/database/prisma.service.js';
import { slugCandidate, slugify } from '../../common/text/slug.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { PartnerType } from '../../generated/prisma/enums.js';
import { StorageService } from '../../storage/storage.service.js';
import type {
  CreatePartnerDto,
  UpdatePartnerDto,
} from './dto/partner-input.dto.js';
import type { AdminPartnerDto } from './dto/partner.dto.js';
import {
  chapterToday,
  domainOf,
  fromDateText,
  isPast,
  toDateText,
} from './partner-groups.js';
import {
  ADMIN_SELECT,
  type AdminRow,
  toAdminDto,
} from './partners-query.service.js';

export const MAX_LOGO_BYTES = 2 * 1024 * 1024;

type Tx = Prisma.TransactionClient;

/**
 * Changes to partners (SPO-01, SPO-04). Every change checks the admin's section, happens in one
 * transaction with its audit entry, and locks the row, so two admins cannot overwrite each other
 * half-way.
 */
@Injectable()
export class PartnersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly scope: ScopeService,
    private readonly storage: StorageService,
  ) {}

  create(
    principal: Principal,
    dto: CreatePartnerDto,
  ): Promise<AdminPartnerDto> {
    this.scope.assertWithinScope(principal, domainOf(dto.type));
    const data = {
      name: dto.name,
      type: dto.type,
      website: dto.website ?? null,
      description: dto.description ?? null,
      startDate: dto.startDate ? fromDateText(dto.startDate) : null,
      endDate: dto.endDate ? fromDateText(dto.endDate) : null,
      isFeatured: dto.isFeatured ?? false,
    };
    assertDates(data.startDate, data.endDate);

    return this.transaction(async (tx) => {
      // One creation at a time, so two partners with the same name cannot race for one slug.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('partners.create'))`;
      const row = await tx.partner.create({
        data: {
          ...data,
          slug: await freeSlug(tx, dto.name),
          displayOrder: await nextOrder(tx, dto.type),
        },
        select: ADMIN_SELECT,
      });
      await this.record(tx, principal, AuditAction.CREATE, row, {
        after: snapshot(row),
      });
      return toAdminDto(row);
    });
  }

  update(
    principal: Principal,
    id: string,
    dto: UpdatePartnerDto,
  ): Promise<AdminPartnerDto> {
    return this.change(principal, id, async (tx, before) => {
      const type = dto.type ?? before.type;
      // Moving a partner to the other page needs both sections.
      this.scope.assertWithinScope(principal, domainOf(type));
      const startDate = dateOr(dto.startDate, before.startDate);
      const endDate = dateOr(dto.endDate, before.endDate);
      assertDates(startDate, endDate);
      return tx.partner.update({
        where: { id },
        data: {
          name: dto.name ?? before.name,
          type,
          website: dto.website === undefined ? before.website : dto.website,
          description:
            dto.description === undefined
              ? before.description
              : dto.description,
          startDate,
          endDate,
          isFeatured: dto.isFeatured ?? before.isFeatured,
          ...(type !== before.type && {
            displayOrder: await nextOrder(tx, type),
          }),
        },
        select: ADMIN_SELECT,
      });
    });
  }

  /** Ends the partnership; the partner stays public under "Past partners" (SPO-04). */
  archive(
    principal: Principal,
    id: string,
    endDateText: string | null | undefined,
  ): Promise<AdminPartnerDto> {
    const endDate = endDateText ? fromDateText(endDateText) : chapterToday();
    return this.change(principal, id, (tx, before) => {
      assertDates(before.startDate, endDate);
      return tx.partner.update({
        where: { id },
        data: { endDate },
        select: ADMIN_SELECT,
      });
    });
  }

  /** Swaps places with the next partner of the same type that is listed beside it. */
  move(
    principal: Principal,
    id: string,
    direction: 'up' | 'down',
  ): Promise<AdminPartnerDto> {
    return this.change(principal, id, async (tx, before) => {
      const rows = await tx.$queryRaw<
        { id: string; display_order: number; end_date: Date | null }[]
      >`
        SELECT id, display_order, end_date FROM partners
        WHERE type = ${before.type}::partner_type AND deleted_at IS NULL
        ORDER BY display_order, created_at, id
        FOR UPDATE`;
      const today = chapterToday();
      const past = isPast(before.endDate, today);
      const peers = rows.filter((row) => isPast(row.end_date, today) === past);
      const at = peers.findIndex((row) => row.id === id);
      const other = peers[at + (direction === 'up' ? -1 : 1)];
      if (other) {
        const [from, to] = [id, other.id].map((wanted) =>
          rows.findIndex((row) => row.id === wanted),
        );
        [rows[from], rows[to]] = [rows[to], rows[from]];
        // Renumbering also repairs equal numbers, for example after a restore.
        for (const [index, row] of rows.entries()) {
          if (row.display_order === index) continue;
          await tx.partner.update({
            where: { id: row.id },
            data: { displayOrder: index },
          });
        }
      }
      return tx.partner.findUniqueOrThrow({
        where: { id },
        select: ADMIN_SELECT,
      });
    });
  }

  /** Hides the partner everywhere; nothing is destroyed. */
  async remove(principal: Principal, id: string): Promise<void> {
    await this.change(
      principal,
      id,
      (tx) =>
        tx.partner.update({
          where: { id },
          data: { deletedAt: new Date() },
          select: ADMIN_SELECT,
        }),
      AuditAction.DELETE,
    );
  }

  restore(principal: Principal, id: string): Promise<AdminPartnerDto> {
    return this.transaction(async (tx) => {
      const before = await lock(tx, id);
      this.scope.assertWithinScope(principal, domainOf(before.type));
      if (before.deletedAt === null) return toAdminDto(before);
      const row = await tx.partner.update({
        where: { id },
        data: { deletedAt: null },
        select: ADMIN_SELECT,
      });
      await this.record(tx, principal, AuditAction.RESTORE, row, {
        after: snapshot(row),
      });
      return toAdminDto(row);
    });
  }

  /**
   * New file first, then the row, then the old file: at every point the row names a file that
   * exists. Access is checked before anything is uploaded, and again under the lock.
   */
  async setLogo(
    principal: Principal,
    id: string,
    file: Buffer,
  ): Promise<AdminPartnerDto> {
    const current = await this.prisma.partner.findFirst({
      where: { id, deletedAt: null },
      select: { type: true },
    });
    if (!current) throw notFound();
    this.scope.assertWithinScope(principal, domainOf(current.type));

    const { url } = await this.storage.uploadImage(
      'partners',
      file,
      MAX_LOGO_BYTES,
    );
    try {
      return await this.replaceLogo(principal, id, url);
    } catch (error) {
      await this.storage.deleteByUrl(url);
      throw error;
    }
  }

  removeLogo(principal: Principal, id: string): Promise<AdminPartnerDto> {
    return this.replaceLogo(principal, id, null);
  }

  private async replaceLogo(
    principal: Principal,
    id: string,
    logoUrl: string | null,
  ): Promise<AdminPartnerDto> {
    let previous: string | null = null;
    const saved = await this.change(principal, id, (tx, before) => {
      previous = before.logoUrl;
      return tx.partner.update({
        where: { id },
        data: { logoUrl },
        select: ADMIN_SELECT,
      });
    });
    if (previous) await this.storage.deleteByUrl(previous);
    return saved;
  }

  /** Locks a live partner, checks its section, applies `work`, and audits what changed. */
  private change(
    principal: Principal,
    id: string,
    work: (tx: Tx, before: AdminRow) => Promise<AdminRow>,
    action: AuditAction = AuditAction.UPDATE,
  ): Promise<AdminPartnerDto> {
    return this.transaction(async (tx) => {
      const before = await lock(tx, id);
      this.scope.assertWithinScope(principal, domainOf(before.type));
      if (before.deletedAt !== null) throw notFound();
      const after = await work(tx, before);
      if (action === AuditAction.DELETE) {
        await this.record(tx, principal, action, after, {
          before: snapshot(before),
        });
      } else if (!isDeepStrictEqual(snapshot(before), snapshot(after))) {
        await this.record(tx, principal, action, after, {
          before: snapshot(before),
          after: snapshot(after),
        });
      }
      return toAdminDto(after);
    });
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
    row: AdminRow,
    data: { before?: Prisma.InputJsonObject; after?: Prisma.InputJsonObject },
  ): Promise<void> {
    return this.audit.record(
      {
        actor: { userId: principal.userId },
        action,
        entityType: AuditEntityType.PARTNER,
        entityId: row.id,
        ...data,
        after: { ...data.after, subject: row.name },
      },
      tx,
    );
  }
}

const notFound = () =>
  new NotFoundException('This partner does not exist or was removed.');

async function lock(tx: Tx, id: string): Promise<AdminRow> {
  await tx.$queryRaw`SELECT id FROM partners WHERE id = ${id}::uuid FOR UPDATE`;
  const row = await tx.partner.findUnique({
    where: { id },
    select: ADMIN_SELECT,
  });
  if (!row) throw notFound();
  return row;
}

/** Slugs are never reused, so removed partners count as taken. */
async function freeSlug(tx: Tx, name: string): Promise<string> {
  const base = slugify(name, 'partner');
  for (let attempt = 1; ; attempt += 1) {
    const slug = slugCandidate(base, attempt);
    const taken = await tx.partner.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!taken) return slug;
  }
}

async function nextOrder(tx: Tx, type: PartnerType): Promise<number> {
  const { _max } = await tx.partner.aggregate({
    where: { type },
    _max: { displayOrder: true },
  });
  return (_max.displayOrder ?? -1) + 1;
}

/** `undefined` keeps the stored date, null clears it. */
function dateOr(text: string | null | undefined, stored: Date | null) {
  if (text === undefined) return stored;
  return text === null ? null : fromDateText(text);
}

function assertDates(startDate: Date | null, endDate: Date | null): void {
  if (startDate && endDate && endDate < startDate) {
    throw new BadRequestException({
      message: 'Validation failed',
      details: [
        {
          field: 'endDate',
          messages: ['The end date must not be before the start date.'],
        },
      ],
    });
  }
}

/** What the audit log keeps: everything an admin can change. */
function snapshot(row: AdminRow): Prisma.InputJsonObject {
  return {
    name: row.name,
    type: row.type,
    logoUrl: row.logoUrl,
    website: row.website,
    description: row.description,
    startDate: toDateText(row.startDate),
    endDate: toDateText(row.endDate),
    isFeatured: row.isFeatured,
    position: row.displayOrder + 1,
  };
}
