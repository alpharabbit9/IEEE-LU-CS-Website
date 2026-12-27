import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import type { Principal } from '../../auth/principal.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../../common/database/prisma.service.js';
import { slugCandidate, slugify } from '../../common/text/slug.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  CreateCategoryDto,
  UpdateCategoryDto,
} from '../dto/event-input.dto.js';
import type { AdminCategoryDto } from '../dto/event.dto.js';
import {
  categoryNotFound,
  EventCategoryExistsException,
} from '../events.errors.js';

type Tx = Prisma.TransactionClient;

const SELECT = {
  id: true,
  slug: true,
  name: true,
  description: true,
  isActive: true,
  _count: { select: { events: true } },
} satisfies Prisma.EventCategorySelect;
type Row = Prisma.EventCategoryGetPayload<{ select: typeof SELECT }>;

const IN_ORDER = [
  { displayOrder: 'asc' },
  { id: 'asc' },
] satisfies Prisma.EventCategoryOrderByWithRelationInput[];

/** EVT-03. A category is retired, never deleted: past events keep it. */
@Injectable()
export class EventCategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<AdminCategoryDto[]> {
    const rows = await this.prisma.eventCategory.findMany({
      select: SELECT,
      orderBy: IN_ORDER,
    });
    return rows.map(toDto);
  }

  create(principal: Principal, dto: CreateCategoryDto) {
    return this.change(async (tx) => {
      await assertNameFree(tx, dto.name, null);
      const { _max } = await tx.eventCategory.aggregate({
        _max: { displayOrder: true },
      });
      const row = await tx.eventCategory.create({
        data: {
          name: dto.name,
          description: dto.description ?? null,
          slug: await freeSlug(tx, dto.name),
          displayOrder: (_max.displayOrder ?? -1) + 1,
        },
        select: SELECT,
      });
      await this.record(tx, principal, AuditAction.CREATE, row, {
        after: snapshot(row),
      });
      return toDto(row);
    });
  }

  /** The slug stays: it is part of shared `/events?category=` links. */
  update(principal: Principal, id: string, dto: UpdateCategoryDto) {
    return this.change(async (tx) => {
      const before = await tx.eventCategory.findUnique({
        where: { id },
        select: SELECT,
      });
      if (!before) throw categoryNotFound();
      if (dto.name) await assertNameFree(tx, dto.name, id);
      const row = await tx.eventCategory.update({
        where: { id },
        data: dto,
        select: SELECT,
      });
      const [old, now] = [snapshot(before), snapshot(row)];
      if (JSON.stringify(old) !== JSON.stringify(now)) {
        await this.record(tx, principal, AuditAction.UPDATE, row, {
          before: old,
          after: now,
        });
      }
      return toDto(row);
    });
  }

  /** @returns the whole list in its new order. */
  move(
    principal: Principal,
    id: string,
    direction: 'up' | 'down',
  ): Promise<AdminCategoryDto[]> {
    return this.change(async (tx) => {
      const rows = await tx.eventCategory.findMany({
        select: SELECT,
        orderBy: IN_ORDER,
      });
      const from = rows.findIndex((row) => row.id === id);
      if (from === -1) throw categoryNotFound();
      const to = from + (direction === 'up' ? -1 : 1);
      if (to < 0 || to >= rows.length) return rows.map(toDto);
      const moved = rows[from];
      [rows[from], rows[to]] = [rows[to], rows[from]];
      for (const [displayOrder, row] of rows.entries()) {
        await tx.eventCategory.update({
          where: { id: row.id },
          data: { displayOrder },
        });
      }
      await this.record(tx, principal, AuditAction.UPDATE, moved, {
        before: { position: from + 1 },
        after: { position: to + 1 },
      });
      return rows.map(toDto);
    });
  }

  /** Changes take turns: names, slugs and the order all depend on the other rows. */
  private change<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('event_categories'))`;
        return work(tx);
      },
      { timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS },
    );
  }

  private record(
    tx: Tx,
    principal: Principal,
    action: AuditAction,
    row: { id: string; name: string },
    data: { before?: Prisma.InputJsonObject; after: Prisma.InputJsonObject },
  ): Promise<void> {
    return this.audit.record(
      {
        actor: { userId: principal.userId },
        action,
        entityType: AuditEntityType.EVENT_CATEGORY,
        entityId: row.id,
        ...data,
        after: { ...data.after, subject: row.name },
      },
      tx,
    );
  }
}

const snapshot = (row: Row): Prisma.InputJsonObject => ({
  name: row.name,
  description: row.description,
  isActive: row.isActive,
});

function toDto({ _count, ...row }: Row): AdminCategoryDto {
  return { ...row, eventCount: _count.events };
}

async function assertNameFree(
  tx: Tx,
  name: string,
  ownId: string | null,
): Promise<void> {
  const other = await tx.eventCategory.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      ...(ownId && { id: { not: ownId } }),
    },
    select: { id: true },
  });
  if (other) throw new EventCategoryExistsException();
}

async function freeSlug(tx: Tx, name: string): Promise<string> {
  const base = slugify(name, 'category');
  for (let attempt = 1; ; attempt += 1) {
    const slug = slugCandidate(base, attempt);
    if (!(await tx.eventCategory.findUnique({ where: { slug } }))) return slug;
  }
}
