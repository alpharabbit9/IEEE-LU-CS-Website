import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { fromDateText, toDateText } from '../../common/dates.js';
import { decodeCursor, encodeCursor } from '../../common/http/cursor.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { AchievementVisibilityService } from '../../members/achievement-visibility.service.js';
import {
  MemberCardsService,
  type PublicMemberRef,
} from '../../members/member-cards.service.js';
import { type AchievementRow, WITH_CATEGORY } from './achievement-record.js';
import type {
  AchievementCategoryDto,
  AchievementFiltersDto,
  AchievementsQueryDto,
  PublicAchievementDto,
  PublicAchievementListDto,
} from './dto/achievement.dto.js';

const PUBLISHED = { status: 'APPROVED', deletedAt: null } as const;

/**
 * Published achievements (ACH-03, MEM-08). One that its member hides, or whose member has no public
 * profile, is in none of these answers and not counted either (PRIV-04, PRIV-05).
 */
@Injectable()
export class PublicAchievementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cards: MemberCardsService,
    private readonly visibility: AchievementVisibilityService,
  ) {}

  async list(query: AchievementsQueryDto): Promise<PublicAchievementListDto> {
    const { visible, authors } = await this.visible();
    const memberId =
      query.member &&
      [...authors].find(([, { slug }]) => slug === query.member)?.[0];
    if (query.member && !memberId) {
      return { items: [], nextCursor: null, total: 0 };
    }
    const where: Prisma.AchievementWhereInput = {
      ...visible,
      ...(memberId && { memberId }),
      ...(query.category && { category: { slug: query.category } }),
      ...(query.year && {
        achievementDate: {
          gte: fromDateText(`${query.year}-01-01`),
          lte: fromDateText(`${query.year}-12-31`),
        },
      }),
    };
    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const [found, total] = await Promise.all([
      this.prisma.achievement.findMany({
        where: cursor
          ? { AND: [where, before(fromDateText(cursor.value), cursor.id)] }
          : where,
        include: WITH_CATEGORY,
        orderBy: [{ achievementDate: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      }),
      this.prisma.achievement.count({ where }),
    ]);
    const rows = found.slice(0, query.limit);
    const last = rows.at(-1);
    return {
      items: rows.map((row) => ({
        ...toPublic(row),
        author: authors.get(row.memberId)!,
      })),
      nextCursor:
        last && found.length > rows.length
          ? encodeCursor({
              value: toDateText(last.achievementDate)!,
              id: last.id,
            })
          : null,
      total,
    };
  }

  /** Only choices that lead to something. */
  async filters(): Promise<AchievementFiltersDto> {
    const { visible, authors } = await this.visible();
    const rows = await this.prisma.achievement.findMany({
      where: visible,
      select: {
        achievementDate: true,
        memberId: true,
        category: { select: { slug: true, name: true, displayOrder: true } },
      },
    });
    const categories = new Map(
      rows
        .map(({ category }) => category)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map(({ slug, name }) => [slug, { slug, name }]),
    );
    const members = new Map(
      rows.map(({ memberId }) => {
        const { slug, fullName } = authors.get(memberId)!;
        return [slug, { slug, name: fullName }];
      }),
    );
    return {
      years: [
        ...new Set(rows.map((row) => row.achievementDate.getUTCFullYear())),
      ].sort((a, b) => b - a),
      categories: [...categories.values()],
      members: [...members.values()].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    };
  }

  /** For the profile and the journey; the caller has already checked that the profile is public. */
  async ofMember(memberId: string): Promise<PublicAchievementDto[]> {
    const hidden = await this.visibility.hiddenIds([memberId]);
    const rows = await this.prisma.achievement.findMany({
      where: { ...PUBLISHED, memberId, id: { notIn: [...hidden] } },
      include: WITH_CATEGORY,
      orderBy: [{ achievementDate: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toPublic);
  }

  /** For the forms. */
  categories(): Promise<AchievementCategoryDto[]> {
    return this.prisma.achievementCategory.findMany({
      where: { isActive: true },
      select: { id: true, slug: true, name: true },
      orderBy: { displayOrder: 'asc' },
    });
  }

  private async visible(): Promise<{
    visible: Prisma.AchievementWhereInput;
    authors: Map<string, PublicMemberRef>;
  }> {
    const holders = await this.prisma.achievement.groupBy({
      by: ['memberId'],
      where: PUBLISHED,
    });
    const ids = holders.map(({ memberId }) => memberId);
    const [authors, hidden] = await Promise.all([
      this.cards.publicRefs(ids),
      this.visibility.hiddenIds(ids),
    ]);
    return {
      authors,
      visible: {
        ...PUBLISHED,
        memberId: { in: [...authors.keys()] },
        id: { notIn: [...hidden] },
      },
    };
  }
}

const before = (date: Date, id: string): Prisma.AchievementWhereInput => ({
  OR: [
    { achievementDate: { lt: date } },
    { achievementDate: date, id: { lt: id } },
  ],
});

const toPublic = (row: AchievementRow): PublicAchievementDto => ({
  id: row.id,
  title: row.title,
  category: { slug: row.category.slug, name: row.category.name },
  rank: row.rank,
  issuer: row.issuer,
  eventName: row.eventName,
  achievementDate: toDateText(row.achievementDate)!,
  description: row.description,
  // A project that was taken off the site is not mentioned either.
  project:
    row.project?.status === 'APPROVED' && !row.project.deletedAt
      ? { slug: row.project.slug, title: row.project.title }
      : null,
});
