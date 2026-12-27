import { Injectable } from '@nestjs/common';
import { ScopeService } from '../access-control/scope.service.js';
import { AuditAction } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma, Submission } from '../generated/prisma/client.js';
import type { ContentAdapter, Tx } from './content-adapter.js';
import { ReviewQueueService } from './review-queue.service.js';
import {
  canAuthorEdit,
  canReviewerEdit,
  type SubmissionStatus,
} from './submission-status.js';
import { SubmissionWorkflowService } from './submission-workflow.service.js';
import {
  submissionNotFound,
  SubmissionLockedException,
} from './submissions.errors.js';

type Snapshot = Record<string, Prisma.InputJsonValue | null>;

/** What a reviewer's edit did, for the audit log (SUB-05). */
export interface ReviewerEdit<T> {
  result: T;
  before: Snapshot;
  after: Snapshot;
  subject: string;
}

/**
 * Who may change submitted content and when. The same for every type, so posts, projects and
 * publications bring only the change itself (SUB-07).
 */
@Injectable()
export class ContentEditingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workflow: SubmissionWorkflowService,
    private readonly queue: ReviewQueueService,
    private readonly scope: ScopeService,
    private readonly audit: AuditService,
  ) {}

  /** The caller's own submission. Someone else's does not exist here. */
  async mine(
    principal: Principal,
    adapter: ContentAdapter,
    contentId: string,
  ): Promise<Submission> {
    const found = await this.prisma.submission.findFirst({
      where: {
        contentType: adapter.type,
        contentId,
        authorMemberId: principal.memberId,
      },
    });
    if (!found) throw submissionNotFound();
    return found;
  }

  /** Runs a change to the caller's own draft, or to one that came back. */
  async asAuthor<T>(
    principal: Principal,
    adapter: ContentAdapter,
    contentId: string,
    change: (tx: Tx, status: SubmissionStatus) => Promise<T>,
  ): Promise<T> {
    await this.mine(principal, adapter, contentId);
    return this.prisma.$transaction(async (tx) => {
      const status = (await this.workflow.lock(tx, { contentId }))
        .status as SubmissionStatus;
      if (!canAuthorEdit(status)) throw new SubmissionLockedException(status);
      return change(tx, status);
    });
  }

  /** Only a draft goes: from the first submission on it is part of the record. */
  discard<T>(
    principal: Principal,
    adapter: ContentAdapter,
    contentId: string,
    remove: (tx: Tx) => Promise<T>,
  ): Promise<T> {
    return this.asAuthor(principal, adapter, contentId, (tx, status) => {
      if (status !== 'DRAFT') throw new SubmissionLockedException(status);
      return remove(tx);
    });
  }

  /**
   * Swaps a file of the caller's content. Whichever file ends up unused is removed: the old one, or
   * the new one when the change was refused in the meantime.
   */
  async replaceFile(
    principal: Principal,
    adapter: ContentAdapter,
    contentId: string,
    file: {
      /** Null takes the file away. */
      upload: (() => Promise<string>) | null;
      /** Writes the new one down and answers with the old. */
      swap: (tx: Tx, next: string | null) => Promise<string | null>;
      remove: (stored: string) => Promise<void>;
    },
  ): Promise<void> {
    // Checked before the upload as well, so a refused change usually uploads nothing.
    await this.asAuthor(principal, adapter, contentId, () => Promise.resolve());
    const next = file.upload && (await file.upload());
    let old: string | null;
    try {
      old = await this.asAuthor(principal, adapter, contentId, (tx) =>
        file.swap(tx, next),
      );
    } catch (error) {
      if (next) await file.remove(next);
      throw error;
    }
    if (old) await file.remove(old);
  }

  /** For reading: the caller's section covers it and it is not somebody's draft. */
  async assertReviewable(
    principal: Principal,
    adapter: ContentAdapter,
    contentId: string,
  ): Promise<void> {
    this.scope.assertWithinScope(principal, adapter.domain);
    const found = await this.prisma.submission.findFirst({
      where: { contentType: adapter.type, contentId },
    });
    if (!found) throw submissionNotFound();
    this.queue.assertReviewable(principal, found);
  }

  /** Runs a reviewer's correction and records exactly what it changed. */
  async asReviewer<T>(
    principal: Principal,
    adapter: ContentAdapter,
    contentId: string,
    change: (tx: Tx) => Promise<ReviewerEdit<T>>,
  ): Promise<T> {
    await this.assertReviewable(principal, adapter, contentId);
    return this.prisma.$transaction(async (tx) => {
      const status = (await this.workflow.lock(tx, { contentId }))
        .status as SubmissionStatus;
      if (!canReviewerEdit(status)) throw new SubmissionLockedException(status);
      const { result, before, after, subject } = await change(tx);
      const keys = Object.keys(after).filter(
        (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
      );
      if (keys.length > 0) {
        const pick = (from: Snapshot) =>
          Object.fromEntries(keys.map((key) => [key, from[key]]));
        await this.audit.record(
          {
            actor: { userId: principal.userId },
            action: AuditAction.UPDATE,
            entityType: adapter.auditEntity,
            entityId: contentId,
            before: pick(before),
            after: { ...pick(after), subject },
          },
          tx,
        );
      }
      return result;
    });
  }
}
