import { StatisticsSignal } from '../statistics/statistics-signal.js';
import { Injectable } from '@nestjs/common';
import { AuditAction } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import { Clock } from '../common/clock.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { invalidField } from '../common/errors/app-exceptions.js';
import type { Submission } from '../generated/prisma/client.js';
import { MemberContactService } from '../members/member-contact.service.js';
import { EmailService } from '../notifications/email/email.service.js';
import { reviewResultEmail } from '../notifications/email/review.template.js';
import { NotificationService } from '../notifications/in-app/notification.service.js';
import type { ContentAdapter, Tx } from './content-adapter.js';
import { ContentAdapters } from './content-adapters.service.js';
import { canMove, type SubmissionStatus } from './submission-status.js';
import {
  submissionNotFound,
  SubmissionTransitionInvalidException,
} from './submissions.errors.js';

const AUDIT_ACTION: Record<SubmissionStatus, AuditAction> = {
  DRAFT: AuditAction.STATUS_CHANGE,
  SUBMITTED: AuditAction.STATUS_CHANGE,
  UNDER_REVIEW: AuditAction.STATUS_CHANGE,
  APPROVED: AuditAction.APPROVE,
  RETURNED: AuditAction.RETURN,
  REJECTED: AuditAction.REJECT,
  ARCHIVED: AuditAction.UNPUBLISH,
};

/** What the author reads. Only the results of a review are also worth an email. */
const NEWS: Record<
  Exclude<SubmissionStatus, 'DRAFT'>,
  { title: string; text: (what: string) => string; isResult?: boolean }
> = {
  SUBMITTED: {
    title: 'We received your submission',
    text: (what) => `${what} is waiting for review.`,
  },
  UNDER_REVIEW: {
    title: 'Your submission is being reviewed',
    text: (what) => `A reviewer is looking at ${what}.`,
  },
  APPROVED: {
    title: 'Your submission is published',
    text: (what) => `${what} was approved and is on the website now.`,
    isResult: true,
  },
  RETURNED: {
    title: 'Your submission needs changes',
    text: (what) => `${what} came back with a note. Edit it and submit again.`,
    isResult: true,
  },
  REJECTED: {
    title: 'Your submission was not accepted',
    text: (what) => `${what} was not accepted.`,
    isResult: true,
  },
  ARCHIVED: {
    title: 'Your submission is off the website',
    text: (what) => `${what} is no longer shown on the website.`,
  },
};

/**
 * The one state machine of everything members submit (Architecture §32, §53, SUB-01). A move writes
 * the submission, the content's own status, the history, the notification and the audit entry
 * together or not at all.
 */
@Injectable()
export class SubmissionWorkflowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapters: ContentAdapters,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
    private readonly contacts: MemberContactService,
    private readonly email: EmailService,
    private readonly clock: Clock,
    private readonly statistics: StatisticsSignal,
  ) {}

  /** Records new content. Called by its module inside the transaction that creates it. */
  async open(
    tx: Tx,
    adapter: ContentAdapter,
    contentId: string,
    authorMemberId: string,
    actor: Principal,
    status: 'DRAFT' | 'APPROVED' = 'DRAFT',
  ): Promise<Submission> {
    const now = this.clock.now();
    return tx.submission.create({
      data: {
        contentType: adapter.type,
        contentId,
        authorMemberId,
        status,
        ...(status === 'APPROVED' && {
          submittedAt: now,
          reviewedAt: now,
          reviewedBy: actor.userId,
        }),
        history: {
          create: { toStatus: status, changedBy: actor.userId, changedAt: now },
        },
      },
    });
  }

  /** Locks the submission until the transaction ends, so changes to it take turns. */
  async lock(
    tx: Tx,
    where: { id: string } | { contentId: string },
  ): Promise<Submission> {
    const [found] =
      'id' in where
        ? await tx.$queryRaw<{ id: string }[]>`
            SELECT id FROM submissions WHERE id = ${where.id}::uuid FOR UPDATE`
        : await tx.$queryRaw<{ id: string }[]>`
            SELECT id FROM submissions WHERE content_id = ${where.contentId}::uuid FOR UPDATE`;
    if (!found) throw submissionNotFound();
    return tx.submission.findUniqueOrThrow({ where: { id: found.id } });
  }

  /** `authorize` sees the locked submission and throws when the actor may not do this. */
  async move(
    actor: Principal,
    id: string,
    to: SubmissionStatus,
    authorize: (submission: Submission) => void,
    note?: string,
  ): Promise<void> {
    const feedback = note?.trim() || null;
    if ((to === 'RETURNED' || to === 'REJECTED') && !feedback) {
      throw invalidField('feedback', 'Tell the author why.');
    }
    const now = this.clock.now();
    const { submission, adapter } = await this.prisma.$transaction(
      async (tx) => {
        const submission = await this.lock(tx, { id });
        authorize(submission);
        const from = submission.status as SubmissionStatus;
        if (!canMove(from, to)) {
          throw new SubmissionTransitionInvalidException(from, to);
        }
        const adapter = this.adapters.of(submission.contentType);
        if (to === 'SUBMITTED') {
          await adapter.assertComplete?.(tx, submission.contentId);
        }
        const isDecision = ['APPROVED', 'RETURNED', 'REJECTED'].includes(to);
        const isComeback = from === 'ARCHIVED';
        await tx.submission.update({
          where: { id },
          data: {
            status: to,
            // The last note stays readable until the next decision replaces it.
            ...(isDecision && !isComeback && { feedback }),
            ...(to === 'SUBMITTED' && { submittedAt: now }),
            ...(isDecision && { reviewedAt: now, reviewedBy: actor.userId }),
          },
        });
        await adapter.applyStatus(tx, submission.contentId, to, {
          ...(isDecision && { reviewedBy: actor.userId }),
          // The first publication date is kept, also after a time in the archive.
          ...(to === 'APPROVED' && !isComeback && { publishedAt: now }),
        });
        await tx.submissionStatusHistory.create({
          data: {
            submissionId: id,
            fromStatus: from,
            toStatus: to,
            changedBy: actor.userId,
            feedback,
            changedAt: now,
          },
        });
        const title = await this.titleOf(adapter, submission.contentId);
        await this.audit.record(
          {
            actor: { userId: actor.userId },
            action: isComeback ? AuditAction.PUBLISH : AUDIT_ACTION[to],
            entityType: adapter.auditEntity,
            entityId: submission.contentId,
            before: { status: from },
            after: {
              status: to,
              ...(feedback && { feedback }),
              subject: title,
            },
          },
          tx,
        );
        await this.tellAuthor(tx, submission, to, title);
        return { submission, adapter };
      },
    );
    this.statistics.invalidate();
    void this.emailAuthor(adapter, submission, to, feedback);
  }

  private async titleOf(adapter: ContentAdapter, id: string): Promise<string> {
    return (await adapter.titles([id])).get(id) ?? adapter.noun;
  }

  private async tellAuthor(
    tx: Tx,
    submission: Submission,
    to: SubmissionStatus,
    title: string,
  ): Promise<void> {
    if (to === 'DRAFT') return;
    // A roster member without an account has no bell to ring.
    const contact = await this.contacts.of(submission.authorMemberId);
    await this.notifications.add(tx, contact?.userId ? [contact.userId] : [], {
      type: `SUBMISSION_${to}`,
      title: NEWS[to].title,
      message: NEWS[to].text(`“${title}”`),
      data: {
        submissionId: submission.id,
        contentType: submission.contentType,
        contentId: submission.contentId,
      },
    });
  }

  /** After the change is stored: a slow or failing email provider must not undo a decision. */
  private async emailAuthor(
    adapter: ContentAdapter,
    submission: Submission,
    to: SubmissionStatus,
    feedback: string | null,
  ): Promise<void> {
    if (to === 'DRAFT' || !NEWS[to].isResult) return;
    try {
      const contact = await this.contacts.of(submission.authorMemberId);
      if (!contact?.userId || !contact.email) return;
      const title = await this.titleOf(adapter, submission.contentId);
      await this.email.trySend(
        {
          to: contact.email,
          ...reviewResultEmail(NEWS[to].title, [
            NEWS[to].text(`“${title}”`),
            ...(feedback ? [`Note from the reviewer: ${feedback}`] : []),
          ]),
        },
        { submissionId: submission.id },
      );
    } catch {
      // Reading the address failed. The author still has the message on the website.
    }
  }
}
