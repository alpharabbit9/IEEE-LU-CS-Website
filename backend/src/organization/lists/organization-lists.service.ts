import { Injectable } from '@nestjs/common';
import { AuditEntityType } from '../../audit/audit-actions.js';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { slugCandidate, slugify } from '../../common/text/slug.js';
import { toDateText } from '../../common/dates.js';
import {
  OrganizationChangesService,
  type Tx,
} from '../organization-changes.service.js';
import type { OrganizationDto, SaveListItemDto } from '../organization.dto.js';
import {
  organizationNotFound,
  OrganizationItemExistsException,
  OrganizationItemInUseException,
} from '../organization.errors.js';

export const ORGANIZATION_LISTS = ['teams', 'position-titles'] as const;
export type OrganizationList = (typeof ORGANIZATION_LISTS)[number];

interface Row {
  id: string;
  name: string;
  slug: string;
  displayOrder: number;
  isActive: boolean;
  description?: string | null;
  level?: number;
  _count: { positions: number };
}

/** The part of the Prisma models that both lists share. */
interface Table {
  findMany(args: object): Promise<Row[]>;
  create(args: object): Promise<Row>;
  update(args: object): Promise<Row>;
  delete(args: object): Promise<unknown>;
}

const LISTS = {
  teams: {
    entity: AuditEntityType.TEAM,
    noun: 'team',
    // Prisma gives every model its own method types; both tables have the columns of `Row`.
    table: (tx: Tx) => tx.team as unknown as Table,
    own: (dto: SaveListItemDto) =>
      dto.description === undefined ? {} : { description: dto.description },
  },
  'position-titles': {
    entity: AuditEntityType.POSITION_TITLE,
    noun: 'position',
    table: (tx: Tx) => tx.positionTitle as unknown as Table,
    own: (dto: SaveListItemDto) =>
      dto.level === undefined ? {} : { level: dto.level },
  },
} as const;

const COUNTED = { _count: { select: { positions: true } } };
const IN_ORDER = [{ displayOrder: 'asc' }, { id: 'asc' }] as const;

/** Teams and position titles: named, ordered lists that positions refer to (MEM-16). */
@Injectable()
export class OrganizationListsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: OrganizationChangesService,
  ) {}

  /** Everything the committee pages of the dashboard choose from. */
  async all(): Promise<OrganizationDto> {
    const [sessions, open, teams, titles] = await Promise.all([
      this.prisma.session.findMany({
        include: COUNTED,
        orderBy: [{ startDate: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.position.groupBy({
        by: ['sessionId'],
        where: { endDate: null },
        _count: true,
      }),
      this.prisma.team.findMany({ include: COUNTED, orderBy: [...IN_ORDER] }),
      this.prisma.positionTitle.findMany({
        include: COUNTED,
        orderBy: [...IN_ORDER],
      }),
    ]);
    const openIn = new Map(open.map((row) => [row.sessionId, row._count]));
    return {
      sessions: sessions.map((row) => ({
        id: row.id,
        name: row.name,
        startDate: toDateText(row.startDate)!,
        endDate: toDateText(row.endDate)!,
        isCurrent: row.isCurrent,
        positionCount: row._count.positions,
        openCount: openIn.get(row.id) ?? 0,
      })),
      teams: teams.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        isActive: row.isActive,
        positionCount: row._count.positions,
      })),
      titles: titles.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        level: row.level,
        isActive: row.isActive,
        positionCount: row._count.positions,
      })),
    };
  }

  async create(
    principal: Principal,
    list: OrganizationList,
    dto: SaveListItemDto,
  ): Promise<void> {
    const { table, own, entity } = LISTS[list];
    await this.changes.run(async (tx) => {
      const rows = await read(table(tx));
      assertNameFree(rows, dto.name);
      const row = await table(tx).create({
        data: {
          ...(list === 'position-titles' && { level: rows.at(-1)?.level ?? 1 }),
          ...own(dto),
          name: dto.name,
          slug: freeSlug(rows, dto.name),
          isActive: dto.isActive ?? true,
          displayOrder: (rows.at(-1)?.displayOrder ?? -1) + 1,
        },
        include: COUNTED,
      });
      await this.changes.record(
        tx,
        principal,
        entity,
        { id: row.id, subject: row.name },
        null,
        snapshot(row),
      );
    });
  }

  /** The slug stays: it is part of shared filter links. */
  async update(
    principal: Principal,
    list: OrganizationList,
    id: string,
    dto: SaveListItemDto,
  ): Promise<void> {
    const { table, own, entity, noun } = LISTS[list];
    await this.changes.run(async (tx) => {
      const rows = await read(table(tx));
      const before = rows.find((row) => row.id === id);
      if (!before) throw organizationNotFound(noun);
      assertNameFree(rows, dto.name, id);
      const row = await table(tx).update({
        where: { id },
        data: {
          ...own(dto),
          name: dto.name,
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        },
        include: COUNTED,
      });
      await this.changes.record(
        tx,
        principal,
        entity,
        { id, subject: row.name },
        snapshot(before),
        snapshot(row),
      );
    });
  }

  async move(
    principal: Principal,
    list: OrganizationList,
    id: string,
    direction: 'up' | 'down',
  ): Promise<void> {
    const { table, entity, noun } = LISTS[list];
    await this.changes.run(async (tx) => {
      const rows = await read(table(tx));
      const from = rows.findIndex((row) => row.id === id);
      if (from === -1) throw organizationNotFound(noun);
      const to = from + (direction === 'up' ? -1 : 1);
      if (to < 0 || to >= rows.length) return;
      const moved = rows[from];
      [rows[from], rows[to]] = [rows[to], rows[from]];
      for (const [displayOrder, row] of rows.entries()) {
        if (row.displayOrder === displayOrder) continue;
        await table(tx).update({
          where: { id: row.id },
          data: { displayOrder },
        });
      }
      await this.changes.record(
        tx,
        principal,
        entity,
        { id, subject: moved.name },
        { position: from + 1 },
        { position: to + 1 },
      );
    });
  }

  /** Only while nothing refers to it; afterwards it can be retired. */
  async remove(
    principal: Principal,
    list: OrganizationList,
    id: string,
  ): Promise<void> {
    const { table, entity, noun } = LISTS[list];
    await this.changes.run(async (tx) => {
      const row = (await read(table(tx))).find((one) => one.id === id);
      if (!row) throw organizationNotFound(noun);
      if (row._count.positions > 0) throw new OrganizationItemInUseException();
      await table(tx).delete({ where: { id } });
      await this.changes.record(
        tx,
        principal,
        entity,
        { id, subject: row.name },
        snapshot(row),
        null,
      );
    });
  }
}

const read = (table: Table): Promise<Row[]> =>
  table.findMany({ include: COUNTED, orderBy: [...IN_ORDER] });

const snapshot = ({ name, isActive, description, level }: Row) => ({
  name,
  isActive,
  ...(description !== undefined && { description }),
  ...(level !== undefined && { level }),
});

function assertNameFree(
  rows: readonly Row[],
  name: string,
  exceptId?: string,
): void {
  const wanted = name.toLowerCase();
  if (
    rows.some((row) => row.id !== exceptId && row.name.toLowerCase() === wanted)
  ) {
    throw new OrganizationItemExistsException();
  }
}

function freeSlug(rows: readonly Row[], name: string): string {
  const taken = new Set(rows.map(({ slug }) => slug));
  const base = slugify(name, 'item');
  for (let attempt = 1; ; attempt += 1) {
    const slug = slugCandidate(base, attempt);
    if (!taken.has(slug)) return slug;
  }
}
