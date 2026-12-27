import { StatisticsSignal } from '../../statistics/statistics-signal.js';
import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import { ScopeService } from '../../access-control/scope.service.js';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { MemberLookupService } from '../../members/member-lookup.service.js';
import { StorageService } from '../../storage/storage.service.js';
import { ReviewQueueService } from '../../submissions/review-queue.service.js';
import {
  canReviewerEdit,
  type SubmissionStatus,
} from '../../submissions/submission-status.js';
import { SubmissionWorkflowService } from '../../submissions/submission-workflow.service.js';
import { SubmissionLockedException } from '../../submissions/submissions.errors.js';
import type { ProjectOptionDto } from '../projects/dto/project.dto.js';
import { ProjectLinksService } from '../projects/project-links.service.js';
import {
  type AchievementRow,
  toColumns,
  toRecord,
  toSnapshot,
  WITH_CATEGORY,
} from './achievement-record.js';
import { AchievementAdapter } from './achievement.adapter.js';
import { AchievementRules } from './achievement-rules.service.js';
import type {
  AchievementInputDto,
  OfficialAchievementDto,
} from './dto/achievement-input.dto.js';
import type { AchievementRecordDto } from './dto/achievement.dto.js';
import { achievementNotFound } from './my-achievements.service.js';

const PROOF_LINK_SECONDS = 300;

/** The reviewer's side: read, correct, look at the proof, or record an official one (SUB-05, ACH-04). */
@Injectable()
export class AdminAchievementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rules: AchievementRules,
    private readonly adapter: AchievementAdapter,
    private readonly workflow: SubmissionWorkflowService,
    private readonly queue: ReviewQueueService,
    private readonly scope: ScopeService,
    private readonly members: MemberLookupService,
    private readonly projects: ProjectLinksService,
    private readonly audit: AuditService,
    private readonly storage: StorageService,
    private readonly statistics: StatisticsSignal,
  ) {}

  async get(principal: Principal, id: string): Promise<AchievementRecordDto> {
    return toRecord(await this.reviewable(principal, id));
  }

  async update(
    principal: Principal,
    id: string,
    dto: AchievementInputDto,
  ): Promise<AchievementRecordDto> {
    await this.reviewable(principal, id);
    this.rules.assertDate(dto.achievementDate);
    return this.prisma.$transaction(async (tx) => {
      const submission = await this.workflow.lock(tx, { contentId: id });
      const status = submission.status as SubmissionStatus;
      if (!canReviewerEdit(status)) throw new SubmissionLockedException(status);
      const before = await tx.achievement.findUniqueOrThrow({
        where: { id },
        include: WITH_CATEGORY,
      });
      await this.rules.assertCategory(tx, dto.categoryId, before.categoryId);
      await this.rules.assertProject(
        tx,
        before.memberId,
        dto.projectId,
        before.projectId,
      );
      const row = await tx.achievement.update({
        where: { id },
        data: toColumns(dto),
        include: WITH_CATEGORY,
      });
      const [old, now] = [toSnapshot(before), toSnapshot(row)];
      const keys = (Object.keys(now) as (keyof typeof now)[]).filter(
        (key) => old[key] !== now[key],
      );
      if (keys.length > 0) {
        const pick = (from: typeof now) =>
          Object.fromEntries(keys.map((key) => [key, from[key]]));
        await this.audit.record(
          {
            actor: { userId: principal.userId },
            action: AuditAction.UPDATE,
            entityType: AuditEntityType.ACHIEVEMENT,
            entityId: id,
            before: pick(old),
            after: { ...pick(now), subject: row.title },
          },
          tx,
        );
      }
      return toRecord(row);
    });
  }

  /** Published at once, with a review record like any other, so it can be archived the same way. */
  async createOfficial(
    principal: Principal,
    { memberId, ...dto }: OfficialAchievementDto,
  ): Promise<AchievementRecordDto> {
    this.scope.assertWithinScope(principal, this.adapter.domain);
    this.rules.assertDate(dto.achievementDate);
    if (!(await this.members.liveIds([memberId])).has(memberId)) {
      throw invalidField('memberId', 'Choose a member.');
    }
    const record = await this.prisma.$transaction(async (tx) => {
      await this.rules.assertCategory(tx, dto.categoryId);
      await this.rules.assertProject(tx, memberId, dto.projectId);
      const row = await tx.achievement.create({
        data: {
          ...toColumns(dto),
          memberId,
          status: 'APPROVED',
          reviewedBy: principal.userId,
          publishedAt: new Date(),
        },
        include: WITH_CATEGORY,
      });
      await this.workflow.open(
        tx,
        this.adapter,
        row.id,
        memberId,
        principal,
        'APPROVED',
      );
      await this.audit.record(
        {
          actor: { userId: principal.userId },
          action: AuditAction.CREATE,
          entityType: AuditEntityType.ACHIEVEMENT,
          entityId: row.id,
          after: { ...toSnapshot(row), subject: row.title },
        },
        tx,
      );
      return toRecord(row);
    });
    this.statistics.invalidate();
    return record;
  }

  /** What the project of an achievement can be: published ones its member worked on. */
  async projectOptions(
    principal: Principal,
    memberId: string,
  ): Promise<ProjectOptionDto[]> {
    this.scope.assertWithinScope(principal, this.adapter.domain);
    return this.projects.options(memberId);
  }

  /** ACH-04: only while a reviewer has to look at it, and only for a few minutes. */
  async proofLink(principal: Principal, id: string): Promise<{ url: string }> {
    const row = await this.reviewable(principal, id);
    if (!row.proofFilePath) throw achievementNotFound();
    if (!['SUBMITTED', 'UNDER_REVIEW'].includes(row.status)) {
      throw new SubmissionLockedException(row.status as SubmissionStatus);
    }
    return {
      url: await this.storage.getSignedUrl(
        row.proofFilePath,
        PROOF_LINK_SECONDS,
      ),
    };
  }

  private async reviewable(
    principal: Principal,
    id: string,
  ): Promise<AchievementRow> {
    this.scope.assertWithinScope(principal, this.adapter.domain);
    const row = await this.prisma.achievement.findFirst({
      where: { id, deletedAt: null },
      include: WITH_CATEGORY,
    });
    if (!row) throw achievementNotFound();
    this.queue.assertReviewable(principal, {
      contentType: this.adapter.type,
      status: row.status,
    });
    return row;
  }
}
