import { ConflictException, Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { type AuditActor, AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { Member } from '../generated/prisma/client.js';
import { slugCandidate, slugifyName } from './slug.js';

/**
 * How many suffixes to try before giving up. Each attempt is one insert, so this only matters when
 * many members share a name; the loop exists for correctness under concurrency, not for speed.
 */
const MAX_SLUG_ATTEMPTS = 50;

export interface CreateMemberInput {
  fullName: string;
  /** `membership_statuses.code`, for example `ACTIVE`. */
  membershipStatusCode: string;
  /** Supabase auth user id, when the person already has an account. */
  userId?: string | null;
  email?: string | null;
  /** Who is creating this member; recorded in the audit row (ROLE-03). */
  actor: AuditActor;
}

/**
 * Internal service: no controller in this phase. Other modules create members through it so slug
 * generation and auditing happen in exactly one place (AGENTS.md §6).
 */
@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Creates a member with a unique, immutable slug derived from the name (IA-01), and the matching
   * `CREATE` audit row in the same transaction. The slug is written here and nowhere else; a later
   * update path must leave it out of its DTO (ADR 0005 §12).
   *
   * Uniqueness is settled by the database, not by a prior lookup: a `SELECT` then `INSERT` would
   * let two concurrent requests pick the same slug. Each attempt takes the next suffix and retries
   * only when the unique index actually rejects the slug.
   */
  async createMember(input: CreateMemberInput): Promise<Member> {
    const status = await this.prisma.membershipStatus.findUniqueOrThrow({
      where: { code: input.membershipStatusCode },
      select: { id: true },
    });
    const base = slugifyName(input.fullName);

    for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS; attempt++) {
      const slug = slugCandidate(base, attempt);
      try {
        return await this.insert(slug, status.id, input);
      } catch (error) {
        if (isSlugConflict(error)) continue;
        throw error;
      }
    }

    throw new ConflictException(
      `Could not derive a free slug from "${input.fullName}".`,
    );
  }

  private insert(
    slug: string,
    membershipStatusId: string,
    input: CreateMemberInput,
  ): Promise<Member> {
    return this.prisma.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          slug,
          fullName: input.fullName,
          userId: input.userId ?? null,
          email: input.email ?? null,
          membershipStatusId,
        },
      });

      await this.audit.record(
        {
          actor: input.actor,
          action: AuditAction.CREATE,
          entityType: AuditEntityType.MEMBER,
          entityId: member.id,
          // Private columns are deliberately not copied into the audit payload.
          after: {
            slug: member.slug,
            fullName: member.fullName,
            membershipStatus: input.membershipStatusCode,
          },
        },
        tx,
      );

      return member;
    });
  }
}

/** True only for a unique-constraint rejection naming the slug, so other conflicts still surface. */
function isSlugConflict(error: unknown): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return false;
  }
  // Prisma's own engine reports the violated constraint as `meta.target`; under a driver adapter
  // (this project runs @prisma/adapter-pg) it arrives as `meta.driverAdapterError.cause.constraint`
  // instead, as `{ fields: [...] }` or `{ index: 'members_slug_key' }`. Match on either.
  const meta: Record<string, unknown> = error.meta ?? {};
  const adapterError = meta.driverAdapterError as
    { cause?: { constraint?: unknown } } | undefined;
  const described = JSON.stringify([
    meta.target,
    adapterError?.cause?.constraint,
  ]);
  return described.includes('slug');
}
