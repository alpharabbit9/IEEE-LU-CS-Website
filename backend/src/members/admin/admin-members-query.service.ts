import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { toDateText } from '../../common/dates.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  ListMembersQueryDto,
  MEMBER_SORTS,
} from '../dto/admin-member-input.dto.js';
import type {
  AdminMemberDto,
  AdminMemberListDto,
  AdminMemberListItemDto,
  StatusChangeDto,
} from '../dto/admin-member.dto.js';
import type { RosterFiltersDto } from '../dto/public-member.dto.js';
import { LINKS_SELECT } from '../member-links.js';
import { MemberLookupService } from '../member-lookup.service.js';
import { memberNotFound } from '../members.errors.js';
import { nameMatches } from '../name-search.js';
import { readPrivacy } from '../privacy.js';

const ORDER_BY: Record<
  (typeof MEMBER_SORTS)[number],
  Prisma.MemberOrderByWithRelationInput[]
> = {
  name_asc: [{ fullName: 'asc' }, { id: 'asc' }],
  name_desc: [{ fullName: 'desc' }, { id: 'desc' }],
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  oldest: [{ createdAt: 'asc' }, { id: 'asc' }],
};

const LIST_SELECT = {
  id: true,
  userId: true,
  slug: true,
  fullName: true,
  preferredName: true,
  photoUrl: true,
  email: true,
  department: true,
  batch: true,
  createdAt: true,
  deletedAt: true,
  membershipStatus: { select: { code: true } },
} satisfies Prisma.MemberSelect;

type ListRow = Prisma.MemberGetPayload<{ select: typeof LIST_SELECT }>;

/** Full member records for admins who hold `member.read` (ADM-03). */
@Injectable()
export class AdminMembersQueryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lookup: MemberLookupService,
  ) {}

  async list(query: ListMembersQueryDto): Promise<AdminMemberListDto> {
    const where: Prisma.MemberWhereInput = {
      deletedAt: query.view === 'removed' ? { not: null } : null,
      ...(query.status && { membershipStatus: { code: query.status } }),
      ...(query.department && { department: query.department }),
      ...(query.batch && { batch: query.batch }),
      ...(query.search && { OR: await this.searchFilters(query.search) }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.member.findMany({
        where,
        select: LIST_SELECT,
        orderBy: ORDER_BY[query.sort],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.member.count({ where }),
    ]);
    return {
      items: rows.map(toListItem),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /** Every department and batch on record, hidden or not: these are for admins. */
  async filters(): Promise<RosterFiltersDto> {
    const distinct = async (field: 'department' | 'batch') => {
      const rows = await this.prisma.member.findMany({
        where: { [field]: { not: null } },
        select: { [field]: true },
        distinct: [field],
      });
      const byNumber = new Intl.Collator('en', { numeric: true });
      return rows
        .flatMap((row) => (row[field] ? [String(row[field])] : []))
        .sort(byNumber.compare);
    };
    const [departments, batches] = await Promise.all([
      distinct('department'),
      distinct('batch'),
    ]);
    return { departments, batches };
  }

  /** Removed members included, so they can be looked at before they are restored. */
  async get(id: string): Promise<AdminMemberDto> {
    const row = await this.prisma.member.findUnique({
      where: { id },
      include: {
        membershipStatus: { select: { code: true } },
        links: LINKS_SELECT,
        statusHistory: {
          orderBy: [{ changedAt: 'desc' }, { id: 'desc' }],
          select: {
            changedBy: true,
            changedAt: true,
            reason: true,
            fromStatus: { select: { code: true } },
            toStatus: { select: { code: true } },
          },
        },
      },
    });
    if (!row) throw memberNotFound();
    const admins = await this.lookup.namesByUserIds(
      row.statusHistory.map(({ changedBy }) => changedBy),
    );
    return {
      ...toListItem(row),
      phone: row.phone,
      studentId: row.studentId,
      ieeeId: row.ieeeId,
      university: row.university,
      section: row.section,
      bio: row.bio,
      joiningDate: toDateText(row.joiningDate),
      alumniSince: toDateText(row.alumniSince),
      ieeeMembershipStatus: row.ieeeMembershipStatus,
      ieeeCsMembershipStatus: row.ieeeCsMembershipStatus,
      links: row.links,
      privacy: readPrivacy(row.privacySettings),
      statusHistory: row.statusHistory.map((change): StatusChangeDto => ({
        from: change.fromStatus?.code ?? null,
        to: change.toStatus.code,
        changedAt: change.changedAt.toISOString(),
        changedBy: admins.get(change.changedBy)?.fullName ?? null,
        reason: change.reason,
      })),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  /** Names forgive typing mistakes; numbers and addresses must contain what was typed. */
  private async searchFilters(
    search: string,
  ): Promise<Prisma.MemberWhereInput[]> {
    const named = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT m.id FROM members m WHERE ${nameMatches(search)}`;
    const contains = { contains: search, mode: 'insensitive' } as const;
    return [
      { id: { in: named.map(({ id }) => id) } },
      { email: contains },
      { studentId: contains },
      { ieeeId: contains },
    ];
  }
}

function toListItem(row: ListRow): AdminMemberListItemDto {
  return {
    id: row.id,
    slug: row.slug,
    fullName: row.fullName,
    preferredName: row.preferredName,
    photoUrl: row.photoUrl,
    email: row.email,
    department: row.department,
    batch: row.batch,
    membershipStatus: row.membershipStatus.code,
    hasAccount: row.userId !== null,
    createdAt: row.createdAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}
