import { StatisticsSignal } from '../statistics/statistics-signal.js';
import { Injectable, NotFoundException } from '@nestjs/common';
import { RoleCode } from '../access-control/role-codes.js';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import { AccountProvisioningService } from '../auth/provisioning/account-provisioning.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Application, Prisma } from '../generated/prisma/client.js';
import { ApplicationStatus } from '../generated/prisma/enums.js';
import {
  applicationApprovedEmail,
  applicationRejectedEmail,
} from '../notifications/email/application.templates.js';
import { EmailService } from '../notifications/email/email.service.js';
import { ApplicationTransitionInvalidException } from './applications.errors.js';

/** APP-02: Submitted → Under review → Approved or Rejected. Nothing leaves a decided status. */
const REQUIRED_STATUS = {
  UNDER_REVIEW: ApplicationStatus.SUBMITTED,
  APPROVED: ApplicationStatus.UNDER_REVIEW,
  REJECTED: ApplicationStatus.UNDER_REVIEW,
} as const;

type NextStatus = keyof typeof REQUIRED_STATUS;

/** Decisions on applications (APP-02..05, ADR 0016). */
@Injectable()
export class ApplicationReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly provisioning: AccountProvisioningService,
    private readonly email: EmailService,
    private readonly statistics: StatisticsSignal,
  ) {}

  async startReview(actor: Principal, id: string): Promise<void> {
    await this.require(id, 'UNDER_REVIEW');
    await this.prisma.$transaction((tx) =>
      this.move(tx, actor, id, 'UNDER_REVIEW', AuditAction.STATUS_CHANGE),
    );
  }

  /** The note stays with the chapter; the applicant's email does not quote it. */
  async reject(actor: Principal, id: string, note: string): Promise<void> {
    const application = await this.require(id, 'REJECTED');
    await this.prisma.$transaction((tx) =>
      this.move(tx, actor, id, 'REJECTED', AuditAction.REJECT, {
        reviewNotes: note,
      }),
    );
    void this.email.trySend(
      { to: application.email, ...applicationRejectedEmail() },
      { applicationId: id },
    );
  }

  /**
   * All or nothing (Architecture §41, §53): the invitation goes out first, because it yields the
   * account id; then member, role, history, audit and this application are written in one
   * transaction; and if that fails, the invited account is deleted again.
   */
  async approve(actor: Principal, id: string): Promise<void> {
    const application = await this.require(id, 'APPROVED');
    await this.provisioning.provisionAccount(
      {
        fullName: application.name,
        email: application.email,
        roleCode: RoleCode.MEMBER,
        scopes: [],
        invitedBy: actor.userId,
        applicant: {
          phone: application.phone,
          studentId: application.studentId,
          department: application.department,
          batch: application.batch,
          ieeeId: application.ieeeMembershipNumber,
        },
      },
      (tx, { memberId }) =>
        this.move(tx, actor, id, 'APPROVED', AuditAction.APPROVE, {
          createdMemberId: memberId,
        }),
    );
    this.statistics.invalidate();
    void this.email.trySend(
      { to: application.email, ...applicationApprovedEmail() },
      { applicationId: id },
    );
  }

  private async require(id: string, next: NextStatus): Promise<Application> {
    const application = await this.prisma.application.findUnique({
      where: { id },
    });
    if (!application) throw new NotFoundException('No such application.');
    if (application.status !== REQUIRED_STATUS[next]) {
      throw new ApplicationTransitionInvalidException(application.status);
    }
    return application;
  }

  /** Matches only while the status is still the expected one, so of two reviewers one wins. */
  private async move(
    tx: Prisma.TransactionClient,
    actor: Principal,
    id: string,
    next: NextStatus,
    action: AuditAction,
    data: Pick<
      Prisma.ApplicationUncheckedUpdateManyInput,
      'reviewNotes' | 'createdMemberId'
    > = {},
  ): Promise<void> {
    const from = REQUIRED_STATUS[next];
    const { count } = await tx.application.updateMany({
      where: { id, status: from },
      data: {
        ...data,
        status: next,
        reviewedBy: actor.userId,
        reviewedAt: new Date(),
      },
    });
    if (count === 0) {
      const { status } = await tx.application.findUniqueOrThrow({
        where: { id },
        select: { status: true },
      });
      throw new ApplicationTransitionInvalidException(status);
    }
    // Personal data and the note stay out of the audit log; the entry names the application by id.
    await this.audit.record(
      {
        actor: { userId: actor.userId },
        action,
        entityType: AuditEntityType.APPLICATION,
        entityId: id,
        before: { status: from },
        after: { status: next },
      },
      tx,
    );
  }
}
