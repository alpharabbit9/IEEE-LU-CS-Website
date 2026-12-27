import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

export const ACCOUNT_SORTS = [
  'newest',
  'oldest',
  'name_asc',
  'name_desc',
] as const;
export type AccountSort = (typeof ACCOUNT_SORTS)[number];

/** A live member who has an account. `email` is private: admin responses only (ADR 0004). */
export interface AccountRecord {
  memberId: string;
  /** Supabase auth user id: the key of the account's roles and scopes. */
  userId: string;
  slug: string;
  fullName: string;
  email: string | null;
  membershipStatus: string;
  createdAt: Date;
}

export interface ListAccountsQuery {
  /** Matches the name or the email, case-insensitively. */
  search?: string;
  /** Only these auth user ids (a role filter resolved by access control). */
  onlyUserIds?: readonly string[];
  /** Never these auth user ids. */
  exceptUserIds?: readonly string[];
  sort: AccountSort;
  skip: number;
  take: number;
}

const ACCOUNT_SELECT = {
  id: true,
  userId: true,
  slug: true,
  fullName: true,
  email: true,
  createdAt: true,
  membershipStatus: { select: { code: true } },
} satisfies Prisma.MemberSelect;

/** Every ordering ends on `id`, so pages stay stable when names or timestamps tie. */
const ORDER_BY: Record<AccountSort, Prisma.MemberOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  oldest: [{ createdAt: 'asc' }, { id: 'asc' }],
  name_asc: [{ fullName: 'asc' }, { id: 'asc' }],
  name_desc: [{ fullName: 'desc' }, { id: 'desc' }],
};

/**
 * Read side of "members who have an account", for the admin-accounts page (ADR 0008 §1). The
 * members module owns `members`, so other modules ask here instead of querying it.
 */
@Injectable()
export class AccountDirectoryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    query: ListAccountsQuery,
  ): Promise<{ items: AccountRecord[]; total: number }> {
    const where = accountWhere(query);
    const [rows, total] = await Promise.all([
      this.prisma.member.findMany({
        where,
        select: ACCOUNT_SELECT,
        orderBy: ORDER_BY[query.sort],
        skip: query.skip,
        take: query.take,
      }),
      this.prisma.member.count({ where }),
    ]);
    return { items: rows.map(toRecord), total };
  }

  /** The live member with an account, or null (no member, soft-deleted, or no account yet). */
  async findByMemberId(
    memberId: string,
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<AccountRecord | null> {
    const row = await client.member.findFirst({
      where: { id: memberId, userId: { not: null }, deletedAt: null },
      select: ACCOUNT_SELECT,
    });
    return row ? toRecord(row) : null;
  }

  /** Which of these auth user ids still belong to a live member (soft-deleted ones cannot sign in). */
  async liveUserIds(
    userIds: readonly string[],
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<string[]> {
    if (userIds.length === 0) return [];
    const rows = await client.member.findMany({
      where: { userId: { in: [...userIds] }, deletedAt: null },
      select: { userId: true },
    });
    return rows.flatMap(({ userId }) => (userId ? [userId] : []));
  }

  /** True when any member row holds the email; soft-deleted rows count, as the unique index does. */
  async isEmailInUse(email: string): Promise<boolean> {
    const owner = await this.prisma.member.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
    return owner !== null;
  }

  /** Whether any member row, removed ones included, holds this auth user id. */
  async isAccountLinked(userId: string): Promise<boolean> {
    const owner = await this.prisma.member.findUnique({
      where: { userId },
      select: { id: true },
    });
    return owner !== null;
  }
}

function accountWhere(query: ListAccountsQuery): Prisma.MemberWhereInput {
  const search = query.search?.trim();
  return {
    deletedAt: null,
    userId: {
      not: null,
      ...(query.onlyUserIds ? { in: [...query.onlyUserIds] } : {}),
      ...(query.exceptUserIds ? { notIn: [...query.exceptUserIds] } : {}),
    },
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
}

function toRecord(
  row: Prisma.MemberGetPayload<{ select: typeof ACCOUNT_SELECT }>,
): AccountRecord {
  return {
    memberId: row.id,
    // The `where` of every query here requires an account.
    userId: row.userId as string,
    slug: row.slug,
    fullName: row.fullName,
    email: row.email,
    membershipStatus: row.membershipStatus.code,
    createdAt: row.createdAt,
  };
}
