import { ConflictException, Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import {
  AccountAlreadyExistsException,
  EmailAlreadyRegisteredException,
} from '../common/errors/app-exceptions.js';
import { ErrorCode } from '../common/errors/error-codes.js';
import type { Prisma } from '../generated/prisma/client.js';
import { namesMatch, normalizeIeeeId } from './roster-identity.js';

/** What an application says about a person beyond their name and email (APP-01). */
export interface ApplicantDetails {
  phone: string;
  studentId: string;
  department: string;
  batch: string;
  ieeeId: string | null;
}

export interface ApplicantIdentity extends ApplicantDetails {
  fullName: string;
  email: string;
}

/** 409. The details point at a member record that is not clearly this person's. */
export class ApplicantMatchConflictException extends ConflictException {
  constructor(message: string) {
    super({ message, code: ErrorCode.APPLICANT_MATCH_CONFLICT });
  }
}

/**
 * Finds the member an approved applicant already is, and links them (Architecture §41 "create /
 * associate member", ADR 0016 §3). The club roster holds members without an account, so approving
 * one of them must complete that record, never add a second one.
 */
@Injectable()
export class ApplicantMembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * The id of the roster member to link, or null to create a new one. Refuses when a match is
   * doubtful: an IEEE number or student ID alone is easy to mistype or to borrow, so the name must
   * agree as it must at sign-up (ADR 0006 §3).
   */
  async findExisting(applicant: ApplicantIdentity): Promise<string | null> {
    const same = (value: string) =>
      ({ equals: value, mode: 'insensitive' }) as const;
    const matches = await this.prisma.member.findMany({
      where: {
        OR: [
          { email: same(applicant.email) },
          { studentId: same(applicant.studentId) },
          ...(applicant.ieeeId
            ? [{ ieeeId: same(normalizeIeeeId(applicant.ieeeId)) }]
            : []),
        ],
      },
      select: { id: true, fullName: true, userId: true, deletedAt: true },
    });
    if (matches.length === 0) return null;
    if (matches.length > 1) {
      throw new ApplicantMatchConflictException(
        'The email address, student ID and IEEE number belong to different members. Check them with the applicant.',
      );
    }
    const [match] = matches;
    if (match.userId) throw EmailAlreadyRegisteredException.forApplicant();
    if (match.deletedAt || !namesMatch(match.fullName, applicant.fullName)) {
      throw new ApplicantMatchConflictException(
        'A member record with a different name, or a removed one, already has this email address, student ID or IEEE number. Check it with the applicant.',
      );
    }
    return match.id;
  }

  /** Completes the roster record inside the caller's transaction; what it already holds stays. */
  async link(
    tx: Prisma.TransactionClient,
    memberId: string,
    userId: string,
    applicant: ApplicantIdentity,
    approvedBy: string,
  ): Promise<void> {
    const before = await tx.member.findUniqueOrThrow({
      where: { id: memberId },
      select: {
        phone: true,
        studentId: true,
        ieeeId: true,
        department: true,
        batch: true,
        membershipStatus: { select: { id: true, code: true } },
      },
    });
    const active = await tx.membershipStatus.findUniqueOrThrow({
      where: { code: 'ACTIVE' },
      select: { id: true, code: true },
    });
    const { count } = await tx.member.updateMany({
      where: { id: memberId, userId: null, deletedAt: null },
      data: {
        userId,
        email: applicant.email,
        phone: before.phone ?? applicant.phone,
        studentId: before.studentId ?? applicant.studentId,
        ieeeId:
          before.ieeeId ??
          (applicant.ieeeId ? normalizeIeeeId(applicant.ieeeId) : null),
        department: before.department ?? applicant.department,
        batch: before.batch ?? applicant.batch,
        membershipStatusId: active.id,
      },
    });
    if (count === 0) throw new AccountAlreadyExistsException();

    if (before.membershipStatus.id !== active.id) {
      await tx.membershipStatusHistory.create({
        data: {
          memberId,
          fromStatusId: before.membershipStatus.id,
          toStatusId: active.id,
          changedBy: approvedBy,
          reason: 'Application approved.',
        },
      });
    }
    await this.audit.record(
      {
        actor: { userId: approvedBy },
        action: AuditAction.UPDATE,
        entityType: AuditEntityType.MEMBER,
        entityId: memberId,
        before: {
          accountLinked: false,
          membershipStatus: before.membershipStatus.code,
        },
        // Private columns are never copied into the audit payload (ADR 0004).
        after: {
          accountLinked: true,
          membershipStatus: active.code,
          via: 'application',
        },
      },
      tx,
    );
  }
}
