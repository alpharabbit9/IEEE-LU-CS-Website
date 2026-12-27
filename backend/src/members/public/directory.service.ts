import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { toDateText } from '../../common/dates.js';
import { decodeCursor, encodeCursor } from '../../common/http/cursor.js';
import { Prisma } from '../../generated/prisma/client.js';
import { MemberCertificatesService } from '../../certificates/member-certificates.service.js';
import { PublicAchievementsService } from '../../content/achievements/public-achievements.service.js';
import { MemberParticipationsService } from '../../events/participations/member-participations.service.js';
import {
  type PositionFilter,
  PositionHistoryService,
  type PublicPositionDto,
} from '../../organization/positions/position-history.service.js';
import type {
  AlumniFiltersDto,
  AlumniListDto,
  MemberFiltersDto,
  PublicMemberCardDto,
  PublicMemberDirectoryDto,
  PublicMemberDto,
} from '../dto/public-member.dto.js';
import { memberNotFound } from '../members.errors.js';
import { nameMatches } from '../name-search.js';
import { PUBLIC_PROFILE_STATUSES, readPrivacy } from '../privacy.js';
import type {
  AlumniQueryDto,
  DirectoryQueryDto,
  MemberPageQueryDto,
} from './directory-query.dto.js';
import { composeJourney } from '../journey/journey.js';

/** Members who show their batch; a missing setting means the default, which is to show it. */
const BATCH_IS_PUBLIC = Prisma.sql`COALESCE(m.privacy_settings ->> 'batch', 'true') <> 'false'`;

const listed = (status: 'ACTIVE' | 'ALUMNI') => Prisma.sql`
  FROM members m
  JOIN membership_statuses s ON s.id = m.membership_status_id
  WHERE s.code = ${status} AND m.deleted_at IS NULL`;

const PROFILE_SELECT = {
  id: true,
  slug: true,
  fullName: true,
  preferredName: true,
  photoUrl: true,
  department: true,
  batch: true,
  university: true,
  bio: true,
  email: true,
  phone: true,
  joiningDate: true,
  alumniSince: true,
  ieeeMembershipStatus: true,
  ieeeCsMembershipStatus: true,
  privacySettings: true,
  membershipStatus: { select: { code: true } },
  links: {
    select: { type: true, url: true },
    orderBy: { displayOrder: 'asc' },
  },
} satisfies Prisma.MemberSelect;

interface CardRow {
  id: string;
  slug: string;
  full_name: string;
  preferred_name: string | null;
  photo_url: string | null;
  department: string | null;
  batch: string | null;
  joining_date: Date | null;
  alumni_since: Date | null;
}

interface Page {
  rows: CardRow[];
  nextCursor: string | null;
  total: number;
}

/**
 * The public face of members (MEM-01..06). Privacy is settled here, before anything leaves the
 * server (PRIV-05): the queries never select a value the member hides from the list, and the profile
 * replaces hidden ones.
 */
@Injectable()
export class MemberDirectoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly positions: PositionHistoryService,
    private readonly participations: MemberParticipationsService,
    private readonly achievements: PublicAchievementsService,
    private readonly certificates: MemberCertificatesService,
  ) {}

  /** Active members by name. A filter never reveals a batch that a member hides. */
  async list(query: DirectoryQueryDto): Promise<PublicMemberDirectoryDto> {
    const { department, batch, position, team } = query;
    const { rows, ...page } = await this.page(
      'ACTIVE',
      query,
      Prisma.sql`
        ${department ? Prisma.sql`AND m.department = ${department}` : Prisma.empty}
        ${batch ? Prisma.sql`AND m.batch = ${batch} AND ${BATCH_IS_PUBLIC}` : Prisma.empty}
        ${await this.holding({ position, team }, true)}`,
    );
    const held = await this.positions.ofMembers(
      rows.map(({ id }) => id),
      true,
    );
    return { ...page, items: rows.map((row) => toCard(row, held)) };
  }

  /** ALU-04, ALU-05: with everything they served as. */
  async alumni(query: AlumniQueryDto): Promise<AlumniListDto> {
    const { session, position } = query;
    const { rows, ...page } = await this.page(
      'ALUMNI',
      query,
      await this.holding({ session, position }, false),
    );
    const held = await this.positions.ofMembers(rows.map(({ id }) => id));
    return {
      ...page,
      items: rows.map((row) => ({
        ...toCard(row, held),
        joiningDate: toDateText(row.joining_date),
        alumniSince: toDateText(row.alumni_since),
      })),
    };
  }

  async alumniFilters(): Promise<AlumniFiltersDto> {
    const { sessions, positions } = await this.positions.filters(
      await this.idsOf('ALUMNI'),
      false,
    );
    return { sessions, positions };
  }

  /** What the directory can be filtered by and has someone for. */
  async filters(): Promise<MemberFiltersDto> {
    const [departments, batches, ids] = await Promise.all([
      this.prisma.$queryRaw<{ value: string }[]>`
        SELECT DISTINCT m.department AS value ${listed('ACTIVE')}
          AND m.department IS NOT NULL ORDER BY value`,
      this.prisma.$queryRaw<{ value: string }[]>`
        SELECT DISTINCT m.batch AS value ${listed('ACTIVE')}
          AND m.batch IS NOT NULL AND ${BATCH_IS_PUBLIC}`,
      this.idsOf('ACTIVE'),
    ]);
    const { positions, teams } = await this.positions.filters(ids, true);
    // Batches are mostly numbers, so "9" comes before "54".
    const byNumber = new Intl.Collator('en', { numeric: true });
    return {
      departments: departments.map(({ value }) => value),
      batches: batches.map(({ value }) => value).sort(byNumber.compare),
      positions,
      teams,
    };
  }

  async profile(slug: string): Promise<PublicMemberDto> {
    const row = await this.prisma.member.findFirst({
      where: {
        slug,
        deletedAt: null,
        membershipStatus: { code: { in: [...PUBLIC_PROFILE_STATUSES] } },
      },
      select: PROFILE_SELECT,
    });
    if (!row) throw memberNotFound();
    const shows = readPrivacy(row.privacySettings);
    const [held, participations, achievements, certificates] =
      await Promise.all([
        this.positions.ofMembers([row.id]),
        this.participations.ofMember(row.id),
        this.achievements.ofMember(row.id),
        this.certificates.publicOfMember(row.id),
      ]);
    const positions = held.get(row.id) ?? [];
    return {
      slug: row.slug,
      fullName: row.fullName,
      preferredName: row.preferredName,
      photoUrl: row.photoUrl,
      department: row.department,
      batch: shows.batch ? row.batch : null,
      university: row.university,
      bio: shows.bio ? row.bio : null,
      email: shows.email ? row.email : null,
      phone: shows.phone ? row.phone : null,
      links: shows.links ? row.links : [],
      membershipStatus: row.membershipStatus.code,
      joiningDate: toDateText(row.joiningDate),
      alumniSince: toDateText(row.alumniSince),
      ieeeMembershipStatus: row.ieeeMembershipStatus,
      ieeeCsMembershipStatus: row.ieeeCsMembershipStatus,
      positions,
      participations,
      achievements,
      certificates,
      journey: composeJourney({
        positions,
        participations,
        achievements,
        certificates,
      }),
    };
  }

  private async page(
    status: 'ACTIVE' | 'ALUMNI',
    query: MemberPageQueryDto,
    filter: Prisma.Sql,
  ): Promise<Page> {
    const matching = Prisma.sql`${listed(status)}
      ${query.search ? Prisma.sql`AND ${nameMatches(query.search)}` : Prisma.empty}
      ${filter}`;
    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const after = cursor
      ? Prisma.sql`AND (m.full_name, m.id) > (${cursor.value}, ${cursor.id}::uuid)`
      : Prisma.empty;
    const [found, [{ total }]] = await Promise.all([
      this.prisma.$queryRaw<CardRow[]>`
        SELECT m.id, m.slug, m.full_name, m.preferred_name, m.photo_url, m.department,
               m.joining_date, m.alumni_since,
               CASE WHEN ${BATCH_IS_PUBLIC} THEN m.batch END AS batch
        ${matching} ${after}
        ORDER BY m.full_name, m.id
        LIMIT ${query.limit + 1}`,
      this.prisma.$queryRaw<[{ total: number }]>`
        SELECT count(*)::int AS total ${matching}`,
    ]);
    const rows = found.slice(0, query.limit);
    const last = rows.at(-1);
    return {
      rows,
      nextCursor:
        last && found.length > rows.length
          ? encodeCursor({ value: last.full_name, id: last.id })
          : null,
      total,
    };
  }

  /** Limits a list to the holders of a position; the committee module knows who they are. */
  private async holding(
    filter: PositionFilter,
    isCurrentOnly: boolean,
  ): Promise<Prisma.Sql> {
    if (!Object.values(filter).some(Boolean)) return Prisma.empty;
    const ids = await this.positions.memberIds(filter, isCurrentOnly);
    return Prisma.sql`AND m.id = ANY(${ids}::uuid[])`;
  }

  private async idsOf(status: 'ACTIVE' | 'ALUMNI'): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<
      { id: string }[]
    >`SELECT m.id ${listed(status)}`;
    return rows.map(({ id }) => id);
  }
}

const toCard = (
  row: CardRow,
  held: ReadonlyMap<string, PublicPositionDto[]>,
): PublicMemberCardDto => ({
  slug: row.slug,
  fullName: row.full_name,
  preferredName: row.preferred_name,
  photoUrl: row.photo_url,
  department: row.department,
  batch: row.batch,
  positions: held.get(row.id) ?? [],
});
