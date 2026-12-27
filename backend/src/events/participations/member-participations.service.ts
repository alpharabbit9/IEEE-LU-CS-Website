import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { PUBLISHED } from '../public/public-events.service.js';
import type { PublicParticipationDto } from './participation.dto.js';

/** What a member took part in, for their public profile and journey (EVT-21). */
@Injectable()
export class MemberParticipationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Latest first; one entry per event. Drafts and archived events are left out. */
  async ofMember(memberId: string): Promise<PublicParticipationDto[]> {
    const rows = await this.prisma.eventParticipation.findMany({
      where: { memberId, deletedAt: null, event: PUBLISHED },
      select: {
        event: { select: { slug: true, title: true, startAt: true } },
        role: { select: { code: true, name: true } },
      },
      orderBy: [
        { event: { startAt: 'desc' } },
        { event: { id: 'asc' } },
        { role: { displayOrder: 'asc' } },
      ],
    });
    const events = new Map<string, PublicParticipationDto>();
    for (const { event, role } of rows) {
      const entry = events.get(event.slug) ?? {
        slug: event.slug,
        title: event.title,
        startAt: event.startAt.toISOString(),
        roles: [],
      };
      entry.roles.push(role);
      events.set(event.slug, entry);
    }
    return [...events.values()];
  }
}
