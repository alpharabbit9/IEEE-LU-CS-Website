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
  /** Stored as given; the roster import passes it already normalised (ADR 0006 §2). */
  ieeeId?: string | null;
  phone?: string | null;
  studentId?: string | null;
  department?: string | null;
  batch?: string | null;
  /** The rest of the record, when an admin fills in the whole form (Phase 17). */
  details?: Pick<
    Prisma.MemberUncheckedCreateInput,
    | 'preferredName'
    | 'bio'
    | 'university'
    | 'section'
    | 'joiningDate'
    | 'alumniSince'
    | 'ieeeMembershipStatus'
    | 'ieeeCsMembershipStatus'
  >;
  /** Who is creating this member; recorded in the audit row (ROLE-03). */
  actor: AuditActor;
  /** Names the flow in the `CREATE` audit row, for example `admin-invite` (ADR 0008 §6). */
  via?: string;
  /** Reason on the initial status-history row, written when a person creates the member. */
  statusReason?: string;
}

/**
 * The one place a member row is created, so slug generation and auditing cannot be skipped
 * (AGENTS.md §6).
 */
@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Creates a member with a unique, immutable slug derived from the name (IA-01), and the matching
   * `CREATE` audit row. The slug is written here and nowhere else; a later update path must leave
   * it out of its DTO (ADR 0005 §12).
   *
   * Uniqueness is settled by the database, not by a prior lookup: a `SELECT` then `INSERT` would
   * let two concurrent requests pick the same slug. Each attempt takes the next suffix and retries
   * only when the unique index actually rejects the slug.
   *
   * When a person (not a system operation) creates the member, the initial status is also written
   * to `membership_status_history`, whose `changed_by` must name someone (schema.md §7.3).
   *
   * @param tx joins the caller's transaction (ADR 0008 §6): each attempt then runs inside a
   *   savepoint, so a collision does not abort that transaction. Without it, each attempt is a
   *   short transaction of its own, which keeps the wait behind a concurrent insert of the same
   *   slug short.
   */
  async createMember(
    input: CreateMemberInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Member> {
    const base = slugifyName(input.fullName);

    for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS; attempt++) {
      const slug = slugCandidate(base, attempt);
      try {
        return tx
          ? await withSlugSavepoint(tx, () => this.insert(tx, slug, input))
          : await this.prisma.$transaction((own) =>
              this.insert(own, slug, input),
            );
      } catch (error) {
        if (isSlugConflict(error)) continue;
        throw error;
      }
    }

    throw new ConflictException(
      `Could not derive a free slug from "${input.fullName}".`,
    );
  }

  private async insert(
    tx: Prisma.TransactionClient,
    slug: string,
    input: CreateMemberInput,
  ): Promise<Member> {
    const status = await tx.membershipStatus.findUniqueOrThrow({
      where: { code: input.membershipStatusCode },
      select: { id: true },
    });
    const member = await tx.member.create({
      data: {
        ...input.details,
        slug,
        fullName: input.fullName,
        userId: input.userId ?? null,
        email: input.email ?? null,
        ieeeId: input.ieeeId ?? null,
        phone: input.phone ?? null,
        studentId: input.studentId ?? null,
        department: input.department ?? null,
        batch: input.batch ?? null,
        membershipStatusId: status.id,
      },
    });

    if ('userId' in input.actor) {
      await tx.membershipStatusHistory.create({
        data: {
          memberId: member.id,
          fromStatusId: null,
          toStatusId: status.id,
          changedBy: input.actor.userId,
          reason: input.statusReason ?? null,
        },
      });
    }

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
          ...(input.via ? { via: input.via } : {}),
        },
      },
      tx,
    );
    return member;
  }
}

/** Runs one slug attempt so that its failure rolls back only the attempt, not the transaction. */
async function withSlugSavepoint<T>(
  tx: Prisma.TransactionClient,
  attempt: () => Promise<T>,
): Promise<T> {
  await tx.$executeRaw`SAVEPOINT member_slug`;
  try {
    const result = await attempt();
    await tx.$executeRaw`RELEASE SAVEPOINT member_slug`;
    return result;
  } catch (error) {
    // If even the rollback fails the transaction is unusable; surface the original cause.
    await tx.$executeRaw`ROLLBACK TO SAVEPOINT member_slug`.catch(() => {
      throw error;
    });
    throw error;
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
