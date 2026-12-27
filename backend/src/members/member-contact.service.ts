import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';

/** Where a member can be reached by the system. Private: never for a response. */
export interface MemberContact {
  userId: string | null;
  email: string | null;
}

@Injectable()
export class MemberContactService {
  constructor(private readonly prisma: PrismaService) {}

  /** Accounts of these members, for the bell. Someone without an account is absent. */
  async userIdsOf(memberIds: readonly string[]): Promise<string[]> {
    const rows = await this.prisma.member.findMany({
      where: { id: { in: [...memberIds] }, deletedAt: null },
      select: { userId: true },
    });
    return rows.flatMap(({ userId }) => (userId ? [userId] : []));
  }

  /** Null for a removed member, who gets no more messages. */
  of(memberId: string): Promise<MemberContact | null> {
    return this.prisma.member.findFirst({
      where: { id: memberId, deletedAt: null },
      select: { userId: true, email: true },
    });
  }
}
