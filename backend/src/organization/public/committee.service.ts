import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { Session } from '../../generated/prisma/client.js';
import { MemberCardsService } from '../../members/member-cards.service.js';
import { MemberLookupService } from '../../members/member-lookup.service.js';
import { organizationNotFound } from '../organization.errors.js';
import type { CommitteeDto } from './committee.dto.js';

/** The committee pages (MEM-16, MEM-18). */
@Injectable()
export class CommitteeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cards: MemberCardsService,
    private readonly names: MemberLookupService,
  ) {}

  async current(): Promise<CommitteeDto> {
    const session = await this.prisma.session.findFirst({
      where: { isCurrent: true },
    });
    return this.committee(session);
  }

  async ofSession(name: string): Promise<CommitteeDto> {
    const session = await this.prisma.session.findUnique({ where: { name } });
    if (!session) throw organizationNotFound('session');
    return this.committee(session);
  }

  /**
   * The running session shows who is in office now; a past one everybody who served in it. Someone
   * whose profile is no longer public is still named, because the record of the chapter stays.
   */
  private async committee(session: Session | null): Promise<CommitteeDto> {
    const [positions, sessions] = await Promise.all([
      session
        ? this.prisma.position.findMany({
            where: {
              sessionId: session.id,
              ...(session.isCurrent && { endDate: null }),
            },
            select: {
              memberId: true,
              title: { select: { name: true, level: true } },
              team: { select: { name: true } },
            },
            orderBy: [
              { title: { level: 'asc' } },
              { title: { displayOrder: 'asc' } },
              { team: { displayOrder: 'asc' } },
              { member: { fullName: 'asc' } },
              { id: 'asc' },
            ],
          })
        : [],
      this.prisma.session.findMany({
        where: { OR: [{ positions: { some: {} } }, { isCurrent: true }] },
        select: { name: true },
        orderBy: { startDate: 'desc' },
      }),
    ]);
    const ids = positions.map(({ memberId }) => memberId);
    const [cards, names] = await Promise.all([
      this.cards.publicRefs(ids),
      this.names.namesByMemberIds(ids),
    ]);
    const seen = new Set<string>();
    return {
      session: session?.name ?? null,
      isCurrent: session?.isCurrent ?? false,
      members: positions.flatMap(({ memberId, title, team }) => {
        // The same office twice in one year (a break in between) is one card.
        const key = `${memberId}/${title.name}/${team?.name ?? ''}`;
        if (seen.has(key)) return [];
        seen.add(key);
        const card = cards.get(memberId);
        return {
          name: card?.fullName ?? names.get(memberId)?.fullName ?? '',
          slug: card?.slug ?? null,
          photoUrl: card?.photoUrl ?? null,
          title: title.name,
          level: title.level,
          team: team?.name ?? null,
        };
      }),
      sessions: sessions.map(({ name }) => name),
    };
  }
}
