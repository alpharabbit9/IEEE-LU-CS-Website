import { Injectable } from '@nestjs/common';
import { ScopeService } from '../access-control/scope.service.js';
import type { Principal } from '../auth/principal.js';
import { PrismaService } from '../common/database/prisma.service.js';
import {
  InsufficientPermissionException,
  ResourceOutsideAdminScopeException,
} from '../common/errors/app-exceptions.js';
import type { Prisma, Submission } from '../generated/prisma/client.js';
import { MemberLookupService } from '../members/member-lookup.service.js';
import type { ContentAdapter, ContentType } from './content-adapter.js';
import { ContentAdapters } from './content-adapters.service.js';
import type {
  SubmissionDetailDto,
  SubmissionListDto,
  SubmissionRowDto,
  SubmissionsQueryDto,
} from './dto/submission.dto.js';
import type { SubmissionStatus } from './submission-status.js';
import { SubmissionWorkflowService } from './submission-workflow.service.js';
import { submissionNotFound } from './submissions.errors.js';

/** The one review queue, for every content type (SUB-07). */
@Injectable()
export class ReviewQueueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapters: ContentAdapters,
    private readonly workflow: SubmissionWorkflowService,
    private readonly scope: ScopeService,
    private readonly members: MemberLookupService,
  ) {}

  /** Longest waiting first, so nobody is forgotten; decided ones latest first. */
  async list(
    principal: Principal,
    { type, status, search, page, pageSize }: SubmissionsQueryDto,
  ): Promise<SubmissionListDto> {
    const adapters = this.within(principal, type);
    const where: Prisma.SubmissionWhereInput = {
      contentType: { in: adapters.map((adapter) => adapter.type) },
      status: status ?? { in: ['SUBMITTED', 'UNDER_REVIEW'] },
      ...(search && {
        OR: [
          {
            contentId: {
              in: (
                await Promise.all(
                  adapters.map((adapter) => adapter.idsMatching(search)),
                )
              ).flat(),
            },
          },
          { author: { fullName: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    };
    const isWaiting =
      !status || status === 'SUBMITTED' || status === 'UNDER_REVIEW';
    const [rows, total] = await Promise.all([
      this.prisma.submission.findMany({
        where,
        orderBy: isWaiting
          ? [{ submittedAt: 'asc' }, { id: 'asc' }]
          : [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.submission.count({ where }),
    ]);
    return { items: await this.toRows(rows), total, page, pageSize };
  }

  async detail(principal: Principal, id: string): Promise<SubmissionDetailDto> {
    const row = await this.prisma.submission.findUnique({
      where: { id },
      include: { history: { orderBy: [{ changedAt: 'desc' }, { id: 'asc' }] } },
    });
    if (!row) throw submissionNotFound();
    const adapter = this.assertReviewable(principal, row);
    const [[head], names] = await Promise.all([
      this.toRows([row]),
      this.members.namesByUserIds(row.history.map((step) => step.changedBy)),
    ]);
    return {
      ...head,
      feedback: row.feedback,
      canPublish: principal.permissions.includes(adapter.publishPermission),
      history: row.history.map((step) => ({
        from: step.fromStatus as SubmissionStatus | null,
        to: step.toStatus as SubmissionStatus,
        changedBy: names.get(step.changedBy)?.fullName ?? null,
        changedAt: step.changedAt.toISOString(),
        feedback: step.feedback,
      })),
    };
  }

  async decide(
    principal: Principal,
    id: string,
    to: SubmissionStatus,
    feedback?: string,
  ): Promise<SubmissionDetailDto> {
    await this.workflow.move(
      principal,
      id,
      to,
      (submission) => {
        const { publishPermission } = this.assertReviewable(
          principal,
          submission,
        );
        const changesTheSite = to === 'APPROVED' || to === 'ARCHIVED';
        if (
          changesTheSite &&
          !principal.permissions.includes(publishPermission)
        ) {
          throw new InsufficientPermissionException(publishPermission);
        }
      },
      feedback,
    );
    return this.detail(principal, id);
  }

  /** The caller may review this one; a draft does not exist for anyone but its author. */
  assertReviewable(
    principal: Principal,
    submission: Pick<Submission, 'contentType' | 'status'>,
  ): ContentAdapter {
    const adapter = this.adapters.of(submission.contentType);
    this.scope.assertWithinScope(principal, adapter.domain);
    if (submission.status === 'DRAFT') throw submissionNotFound();
    return adapter;
  }

  private within(principal: Principal, type?: ContentType): ContentAdapter[] {
    const asked = type ? [this.adapters.of(type)] : this.adapters.all();
    const allowed = asked.filter(({ domain }) =>
      this.scope.isWithinScope(principal, domain),
    );
    if (allowed.length === 0) {
      throw new ResourceOutsideAdminScopeException(asked[0].domain);
    }
    return allowed;
  }

  private async toRows(
    rows: readonly Submission[],
  ): Promise<SubmissionRowDto[]> {
    const [titles, authors] = await Promise.all([
      this.adapters.titles(rows),
      this.members.namesByMemberIds(rows.map((row) => row.authorMemberId)),
    ]);
    return rows.map((row) => ({
      id: row.id,
      contentType: row.contentType as ContentType,
      contentId: row.contentId,
      title: titles.get(row.contentId) ?? 'Removed',
      status: row.status as SubmissionStatus,
      author: {
        memberId: row.authorMemberId,
        name: authors.get(row.authorMemberId)?.fullName ?? 'Unknown member',
      },
      submittedAt: row.submittedAt?.toISOString() ?? null,
    }));
  }
}
