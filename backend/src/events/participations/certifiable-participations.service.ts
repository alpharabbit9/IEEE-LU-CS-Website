import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';

/** A confirmed participation of a member: something a certificate can be issued for (CER-01). */
export interface CertifiableParticipation {
  id: string;
  memberId: string;
  memberName: string;
  roleCode: string;
  roleName: string;
  event: { id: string; title: string };
}

/**
 * The certificates module asks here instead of reading participations itself. People from outside are
 * left out: a certificate belongs to a member (schema.md §16).
 */
@Injectable()
export class CertifiableParticipationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Of one event, by role and name. */
  ofEvent(eventId: string): Promise<CertifiableParticipation[]> {
    return this.find({ eventId });
  }

  byIds(ids: readonly string[]): Promise<CertifiableParticipation[]> {
    return this.find({ id: { in: [...ids] } });
  }

  /** People from outside the chapter, who are on record but cannot get one. */
  externalCount(eventId: string): Promise<number> {
    return this.prisma.eventParticipation.count({
      where: { eventId, memberId: null, deletedAt: null },
    });
  }

  /** Events that have members on record, latest first. */
  events(search: string): Promise<{ id: string; title: string }[]> {
    return this.prisma.event.findMany({
      where: {
        deletedAt: null,
        participations: { some: { deletedAt: null, memberId: { not: null } } },
        ...(search && { title: { contains: search, mode: 'insensitive' } }),
      },
      select: { id: true, title: true },
      orderBy: [{ startAt: 'desc' }, { id: 'desc' }],
      take: 50,
    });
  }

  private async find(
    where: Prisma.EventParticipationWhereInput,
  ): Promise<CertifiableParticipation[]> {
    const rows = await this.prisma.eventParticipation.findMany({
      where: {
        ...where,
        deletedAt: null,
        event: { deletedAt: null },
        member: { deletedAt: null },
      },
      select: {
        id: true,
        member: { select: { id: true, fullName: true } },
        role: { select: { code: true, name: true } },
        event: { select: { id: true, title: true } },
      },
      orderBy: [
        { role: { displayOrder: 'asc' } },
        { member: { fullName: 'asc' } },
        { id: 'asc' },
      ],
    });
    return rows.map(({ id, member, role, event }) => ({
      id,
      memberId: member!.id,
      memberName: member!.fullName,
      roleCode: role.code,
      roleName: role.name,
      event,
    }));
  }
}
