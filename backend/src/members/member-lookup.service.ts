import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';

/** Who a member is, for admin screens that name people (the audit log, plan.md Phase 07). */
export interface MemberName {
  memberId: string;
  userId: string | null;
  fullName: string;
}

const NAME_SELECT = { id: true, userId: true, fullName: true } as const;

/**
 * Names for ids found in history. Soft-deleted members are included on purpose: the audit log must
 * still say who did something after that person's record was archived. The members module owns
 * `members`, so other modules ask here instead of querying it (AGENTS.md §6).
 */
@Injectable()
export class MemberLookupService {
  constructor(private readonly prisma: PrismaService) {}

  /** Keyed by Supabase auth user id; ids with no member are absent. */
  async namesByUserIds(
    userIds: readonly string[],
  ): Promise<Map<string, MemberName>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.prisma.member.findMany({
      where: { userId: { in: [...new Set(userIds)] } },
      select: NAME_SELECT,
    });
    return new Map(
      rows.flatMap((row) => (row.userId ? [[row.userId, toName(row)]] : [])),
    );
  }

  /** Keyed by member id; ids with no member are absent. */
  async namesByMemberIds(
    memberIds: readonly string[],
  ): Promise<Map<string, MemberName>> {
    if (memberIds.length === 0) return new Map();
    const rows = await this.prisma.member.findMany({
      where: { id: { in: [...new Set(memberIds)] } },
      select: NAME_SELECT,
    });
    return new Map(rows.map((row) => [row.id, toName(row)]));
  }

  /** Live members by email, keyed by the lower-case address; unknown addresses are absent. */
  async idsByEmails(emails: readonly string[]): Promise<Map<string, string>> {
    if (emails.length === 0) return new Map();
    const rows = await this.prisma.member.findMany({
      where: {
        deletedAt: null,
        email: { in: [...new Set(emails)], mode: 'insensitive' },
      },
      select: { id: true, email: true },
    });
    return new Map(rows.map(({ id, email }) => [email!.toLowerCase(), id]));
  }

  /** Which of these are live members. */
  async liveIds(memberIds: readonly string[]): Promise<Set<string>> {
    if (memberIds.length === 0) return new Set();
    const rows = await this.prisma.member.findMany({
      where: { id: { in: [...new Set(memberIds)] }, deletedAt: null },
      select: { id: true },
    });
    return new Set(rows.map(({ id }) => id));
  }

  /** Auth user ids of members whose name or email contains `search`, case-insensitively. */
  async userIdsMatching(search: string): Promise<string[]> {
    const rows = await this.prisma.member.findMany({
      where: {
        userId: { not: null },
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      },
      select: { userId: true },
    });
    return rows.flatMap(({ userId }) => (userId ? [userId] : []));
  }
}

function toName(row: {
  id: string;
  userId: string | null;
  fullName: string;
}): MemberName {
  return { memberId: row.id, userId: row.userId, fullName: row.fullName };
}
