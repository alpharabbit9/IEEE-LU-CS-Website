import { Injectable } from '@nestjs/common';
import { ScopeService } from '../../access-control/scope.service.js';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  ListPartnersQueryDto,
  PARTNER_SORTS,
} from './dto/list-partners.query.js';
import type {
  AdminPartnerDto,
  AdminPartnerListDto,
  PublicPartnerDto,
  PublicPartnersDto,
} from './dto/partner.dto.js';
import {
  chapterToday,
  domainOf,
  isPast,
  PARTNER_GROUPS,
  PARTNER_TYPES,
  type PartnerGroup,
  toDateText,
} from './partner-groups.js';

const PUBLIC_SELECT = {
  slug: true,
  name: true,
  type: true,
  logoUrl: true,
  website: true,
  description: true,
  startDate: true,
  endDate: true,
  isFeatured: true,
} satisfies Prisma.PartnerSelect;

export const ADMIN_SELECT = {
  ...PUBLIC_SELECT,
  id: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} satisfies Prisma.PartnerSelect;

type PublicRow = Prisma.PartnerGetPayload<{ select: typeof PUBLIC_SELECT }>;
export type AdminRow = Prisma.PartnerGetPayload<{
  select: typeof ADMIN_SELECT;
}>;

const DISPLAY_ORDER = [
  { displayOrder: 'asc' },
  { createdAt: 'asc' },
  { id: 'asc' },
] satisfies Prisma.PartnerOrderByWithRelationInput[];

const ORDER_BY: Record<
  (typeof PARTNER_SORTS)[number],
  Prisma.PartnerOrderByWithRelationInput[]
> = {
  order: [{ type: 'asc' }, ...DISPLAY_ORDER],
  name: [{ name: 'asc' }, { id: 'asc' }],
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
};

/** Reads of partners: the public pages and the dashboard tables. */
@Injectable()
export class PartnersQueryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scope: ScopeService,
  ) {}

  /** SPO-02, SPO-04. Removed partners never appear. */
  async listPublic(group: PartnerGroup): Promise<PublicPartnersDto> {
    const today = chapterToday();
    const { types } = PARTNER_GROUPS[group];
    const rows = await this.prisma.partner.findMany({
      where: { type: { in: [...types] }, deletedAt: null },
      select: PUBLIC_SELECT,
      orderBy: DISPLAY_ORDER,
    });
    const current = rows.filter((row) => !isPast(row.endDate, today));
    const past = rows.filter((row) => isPast(row.endDate, today));
    return {
      group,
      current: types
        .map((type) => ({
          type,
          partners: current.filter((row) => row.type === type).map(toPublicDto),
        }))
        .filter(({ partners }) => partners.length > 0),
      past: past
        .sort((a, b) => Number(b.endDate) - Number(a.endDate))
        .map(toPublicDto),
    };
  }

  /** ADM-03. A Department Admin sees only the types of their own sections. */
  async listForAdmin(
    principal: Principal,
    query: ListPartnersQueryDto,
  ): Promise<AdminPartnerListDto> {
    if (query.group) {
      const { domain } = PARTNER_GROUPS[query.group];
      this.scope.assertWithinScope(principal, domain);
    }
    const allowed = PARTNER_TYPES.filter(
      (type) =>
        this.scope.isWithinScope(principal, domainOf(type)) &&
        (!query.group ||
          domainOf(type) === PARTNER_GROUPS[query.group].domain) &&
        (!query.type || type === query.type),
    );
    const today = chapterToday();
    const where: Prisma.PartnerWhereInput = {
      type: { in: allowed },
      deletedAt: query.status === 'removed' ? { not: null } : null,
      ...(query.status === 'past' && { endDate: { lte: today } }),
      ...(query.status === 'current' && {
        OR: [{ endDate: null }, { endDate: { gt: today } }],
      }),
      ...(query.search && {
        name: { contains: query.search, mode: 'insensitive' },
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.partner.findMany({
        where,
        select: ADMIN_SELECT,
        orderBy: ORDER_BY[query.sort],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.partner.count({ where }),
    ]);
    return {
      items: rows.map((row) => toAdminDto(row, today)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }
}

function toPublicDto(row: PublicRow): PublicPartnerDto {
  return {
    slug: row.slug,
    name: row.name,
    type: row.type,
    logoUrl: row.logoUrl,
    website: row.website,
    description: row.description,
    startDate: toDateText(row.startDate),
    endDate: toDateText(row.endDate),
    isFeatured: row.isFeatured,
  };
}

export function toAdminDto(
  row: AdminRow,
  today: Date = chapterToday(),
): AdminPartnerDto {
  return {
    ...toPublicDto(row),
    id: row.id,
    isPast: isPast(row.endDate, today),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}
