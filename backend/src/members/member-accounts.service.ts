import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import {
  AccountAlreadyExistsException,
  EmailAlreadyRegisteredException,
  StudentIdAlreadyRegisteredException,
} from '../common/errors/app-exceptions.js';
import { Prisma } from '../generated/prisma/client.js';
import { namesMatch, normalizeIeeeId } from './roster-identity.js';

export interface RosterMatch {
  memberId: string;
  slug: string;
  hasAccount: boolean;
}

export interface MemberContactDetails {
  email: string;
  studentId: string;
}

export interface LinkAccountInput extends MemberContactDetails {
  memberId: string;
  /** The Supabase auth user just created for this member. */
  userId: string;
  department: string;
  batch: string;
  section: string;
}

/**
 * Links a Supabase account to an existing roster member (ADR 0006 §2–4). The members module owns
 * `members`, so the roster lookup and the link live here rather than in the auth module.
 */
@Injectable()
export class MemberAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * The live roster member with this IEEE ID and this name, or null. An unknown ID and a name
   * mismatch both give null, so the caller cannot tell them apart (ADR 0006 §3).
   */
  async findRosterMatch(
    ieeeId: string,
    fullName: string,
  ): Promise<RosterMatch | null> {
    const member = await this.prisma.member.findFirst({
      where: {
        ieeeId: { equals: normalizeIeeeId(ieeeId), mode: 'insensitive' },
        deletedAt: null,
      },
      select: { id: true, slug: true, fullName: true, userId: true },
    });
    if (!member || !namesMatch(member.fullName, fullName)) return null;
    return {
      memberId: member.id,
      slug: member.slug,
      hasAccount: member.userId !== null,
    };
  }

  /**
   * 409 when another member row (soft-deleted ones included: the unique indexes cover them) already
   * holds the email or student ID. Checked before the auth user is created, so the common case
   * needs no compensation; `linkAccount` still maps a concurrent clash.
   */
  async assertContactDetailsAvailable(
    memberId: string,
    { email, studentId }: MemberContactDetails,
  ): Promise<void> {
    const [emailOwner, studentIdOwner] = await Promise.all([
      this.prisma.member.findFirst({
        where: {
          email: { equals: email, mode: 'insensitive' },
          NOT: { id: memberId },
        },
        select: { id: true },
      }),
      this.prisma.member.findFirst({
        where: {
          studentId: { equals: studentId, mode: 'insensitive' },
          NOT: { id: memberId },
        },
        select: { id: true },
      }),
    ]);
    if (emailOwner) throw new EmailAlreadyRegisteredException();
    if (studentIdOwner) throw new StudentIdAlreadyRegisteredException();
  }

  /**
   * Sets `user_id` and the sign-up details on the roster member, inside the caller's transaction.
   * The update only matches while `user_id` is still NULL, so of two concurrent sign-ups for the
   * same member exactly one wins; the other gets 409.
   */
  async linkAccount(
    tx: Prisma.TransactionClient,
    input: LinkAccountInput,
  ): Promise<void> {
    const before = await tx.member.findUnique({
      where: { id: input.memberId },
      select: { department: true, batch: true, section: true },
    });

    let count: number;
    try {
      ({ count } = await tx.member.updateMany({
        where: { id: input.memberId, userId: null, deletedAt: null },
        data: {
          userId: input.userId,
          email: input.email,
          studentId: input.studentId,
          department: input.department,
          batch: input.batch,
          section: input.section,
        },
      }));
    } catch (error) {
      throw mapUniqueViolation(error);
    }
    if (count === 0) throw new AccountAlreadyExistsException();

    await this.audit.record(
      {
        actor: { userId: input.userId },
        action: AuditAction.UPDATE,
        entityType: AuditEntityType.MEMBER,
        entityId: input.memberId,
        before: { accountLinked: false, ...before },
        // Email and student ID are private columns (ADR 0004): named, never copied.
        after: {
          accountLinked: true,
          department: input.department,
          batch: input.batch,
          section: input.section,
          privateFieldsSet: ['email', 'studentId'],
          via: 'self-registration',
        },
      },
      tx,
    );
  }
}

/** Turns a unique-index rejection on email or student ID into its 409; anything else is rethrown. */
function mapUniqueViolation(error: unknown): unknown {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return error;
  }
  // Under @prisma/adapter-pg the constraint arrives in `meta.driverAdapterError`, not
  // `meta.target` (see members.service.ts), so both are inspected.
  const meta: Record<string, unknown> = error.meta ?? {};
  const adapterError = meta.driverAdapterError as
    { cause?: { constraint?: unknown } } | undefined;
  const described = JSON.stringify([
    meta.target,
    adapterError?.cause?.constraint,
  ]);
  if (described.includes('email')) return new EmailAlreadyRegisteredException();
  if (described.includes('student')) {
    return new StudentIdAlreadyRegisteredException();
  }
  return error;
}
