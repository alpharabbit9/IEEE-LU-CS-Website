import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';

export interface CertifiableAchievement {
  id: string;
  title: string;
  memberId: string;
  memberName: string;
}

/** Approved achievements, for the certificates module (CER-01). Hidden ones count: hiding is not undoing. */
@Injectable()
export class CertifiableAchievementsService {
  constructor(private readonly prisma: PrismaService) {}

  async byId(id: string): Promise<CertifiableAchievement | null> {
    return (await this.find({ id }))[0] ?? null;
  }

  /** By title or member. Without a search text it answers with nothing. */
  search(text: string): Promise<CertifiableAchievement[]> {
    const contains = { contains: text, mode: 'insensitive' as const };
    if (!text) return Promise.resolve([]);
    return this.find({
      OR: [{ title: contains }, { member: { fullName: contains } }],
    });
  }

  private async find(where: object): Promise<CertifiableAchievement[]> {
    const rows = await this.prisma.achievement.findMany({
      where: {
        AND: [
          where,
          { status: 'APPROVED', deletedAt: null, member: { deletedAt: null } },
        ],
      },
      select: {
        id: true,
        title: true,
        member: { select: { id: true, fullName: true } },
      },
      orderBy: [{ achievementDate: 'desc' }, { id: 'desc' }],
      take: 10,
    });
    return rows.map(({ id, title, member }) => ({
      id,
      title,
      memberId: member.id,
      memberName: member.fullName,
    }));
  }
}
