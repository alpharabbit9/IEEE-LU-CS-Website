import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import {
  distinctIds,
  MAX_OPTIONS,
  type RecordOption,
  type RecordRef,
} from '../../common/record-ref.js';
import { AchievementVisibilityService } from '../../members/achievement-visibility.service.js';
import { MemberCardsService } from '../../members/member-cards.service.js';

const PUBLISHED = { status: 'APPROVED', deletedAt: null } as const;

/** Published achievements as the history timeline links to them. */
@Injectable()
export class AchievementRefsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cards: MemberCardsService,
    private readonly visibility: AchievementVisibilityService,
  ) {}

  /** Without those a member hides, and those of somebody without a public profile (PRIV-05). */
  async published(
    ids: readonly (string | null)[],
  ): Promise<Map<string, RecordRef>> {
    const rows = await this.prisma.achievement.findMany({
      where: { id: { in: distinctIds(ids) }, ...PUBLISHED },
      select: { id: true, title: true, memberId: true },
    });
    const holders = rows.map(({ memberId }) => memberId);
    const [people, hidden] = await Promise.all([
      this.cards.publicRefs(holders),
      this.visibility.hiddenIds(holders),
    ]);
    return new Map(
      rows.flatMap(({ id, title, memberId }) => {
        const person = people.get(memberId);
        return person && !hidden.has(id)
          ? [[id, { title, key: id, member: person.slug }]]
          : [];
      }),
    );
  }

  /** @param id only this one, when given. */
  async options(search?: string, id?: string): Promise<RecordOption[]> {
    const rows = await this.prisma.achievement.findMany({
      where: {
        ...PUBLISHED,
        id,
        ...(search && { title: { contains: search, mode: 'insensitive' } }),
      },
      select: { id: true, title: true, achievementDate: true },
      orderBy: [{ achievementDate: 'desc' }, { id: 'desc' }],
      take: MAX_OPTIONS,
    });
    return rows.map(({ id: found, title, achievementDate }) => ({
      id: found,
      title,
      year: achievementDate.getUTCFullYear(),
    }));
  }

  countPublished(): Promise<number> {
    return this.prisma.achievement.count({ where: PUBLISHED });
  }
}
