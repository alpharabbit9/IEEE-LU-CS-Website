import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { MemberCardsService } from '../../members/member-cards.service.js';
import type { PublicEventDto } from '../dto/event.dto.js';
import type { PublicParticipantDto } from './participation.dto.js';

/** What everyone may see about who took part (EVT-12). */
@Injectable()
export class PublicParticipantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly members: MemberCardsService,
  ) {}

  /**
   * The count always covers everyone. The list names only members with a public profile: someone
   * external gave their name to the organisers, not to the internet (ADR 0025 §5).
   */
  async of(
    eventId: string,
    isListed: boolean,
  ): Promise<Pick<PublicEventDto, 'participantCount' | 'participants'>> {
    const [counted, participants] = await Promise.all([
      // Someone with two roles is still one person.
      this.prisma.$queryRaw<[{ people: number }]>`
        SELECT count(DISTINCT coalesce(member_id::text, lower(external_email), id::text))::int AS people
        FROM event_participations
        WHERE event_id = ${eventId}::uuid AND deleted_at IS NULL`,
      isListed ? this.list(eventId) : null,
    ]);
    return { participantCount: counted[0].people, participants };
  }

  private async list(eventId: string): Promise<PublicParticipantDto[]> {
    const rows = await this.prisma.eventParticipation.findMany({
      where: { eventId, memberId: { not: null }, deletedAt: null },
      select: {
        memberId: true,
        role: { select: { code: true, name: true } },
      },
      orderBy: { role: { displayOrder: 'asc' } },
    });
    const members = await this.members.publicRefs(
      rows.map(({ memberId }) => memberId),
    );
    const people = new Map<string, PublicParticipantDto>();
    for (const { memberId, role } of rows) {
      const member = members.get(memberId!);
      if (!member) continue;
      const person = people.get(memberId!) ?? { ...member, roles: [] };
      person.roles.push(role);
      people.set(memberId!, person);
    }
    return [...people.values()].sort((a, b) =>
      a.fullName.localeCompare(b.fullName),
    );
  }
}
