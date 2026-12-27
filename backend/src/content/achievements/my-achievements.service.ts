import { Injectable, NotFoundException } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { Submission } from '../../generated/prisma/client.js';
import { AchievementVisibilityService } from '../../members/achievement-visibility.service.js';
import { StorageService } from '../../storage/storage.service.js';
import type { Tx } from '../../submissions/content-adapter.js';
import {
  canAuthorEdit,
  type SubmissionStatus,
} from '../../submissions/submission-status.js';
import { SubmissionWorkflowService } from '../../submissions/submission-workflow.service.js';
import { SubmissionLockedException } from '../../submissions/submissions.errors.js';
import {
  type AchievementRow,
  toColumns,
  toRecord,
  WITH_CATEGORY,
} from './achievement-record.js';
import { AchievementAdapter } from './achievement.adapter.js';
import { AchievementRules } from './achievement-rules.service.js';
import type { AchievementInputDto } from './dto/achievement-input.dto.js';
import type { MyAchievementDto } from './dto/achievement.dto.js';

export const MAX_PROOF_BYTES = 6 * 1024 * 1024;

export const achievementNotFound = () =>
  new NotFoundException('This achievement does not exist.');

/**
 * The author's own achievements (ACH-02, SUB-03). Someone else's does not exist here, and only a
 * draft or a returned one can be changed.
 */
@Injectable()
export class MyAchievementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rules: AchievementRules,
    private readonly adapter: AchievementAdapter,
    private readonly workflow: SubmissionWorkflowService,
    private readonly visibility: AchievementVisibilityService,
    private readonly storage: StorageService,
  ) {}

  async get(principal: Principal, id: string): Promise<MyAchievementDto> {
    const [row, submission, hidden] = await Promise.all([
      this.owned(this.prisma, principal, id),
      this.prisma.submission.findFirst({
        where: { contentType: this.adapter.type, contentId: id },
      }),
      this.visibility.hiddenIds([principal.memberId]),
    ]);
    if (!submission) throw achievementNotFound();
    return {
      ...toRecord(row),
      submissionId: submission.id,
      feedback: submission.feedback,
      isPublic: !hidden.has(id),
    };
  }

  async create(
    principal: Principal,
    dto: AchievementInputDto,
  ): Promise<MyAchievementDto> {
    this.rules.assertDate(dto.achievementDate);
    const id = await this.prisma.$transaction(async (tx) => {
      await this.rules.assertCategory(tx, dto.categoryId);
      await this.rules.assertProject(tx, principal.memberId, dto.projectId);
      const row = await tx.achievement.create({
        data: {
          ...toColumns(dto),
          memberId: principal.memberId,
          status: 'DRAFT',
        },
      });
      await this.workflow.open(
        tx,
        this.adapter,
        row.id,
        principal.memberId,
        principal,
      );
      return row.id;
    });
    return this.get(principal, id);
  }

  async update(
    principal: Principal,
    id: string,
    dto: AchievementInputDto,
  ): Promise<MyAchievementDto> {
    this.rules.assertDate(dto.achievementDate);
    await this.edit(principal, id, async (tx, row) => {
      await this.rules.assertCategory(tx, dto.categoryId, row.categoryId);
      await this.rules.assertProject(
        tx,
        row.memberId,
        dto.projectId,
        row.projectId,
      );
      await tx.achievement.update({ where: { id }, data: toColumns(dto) });
    });
    return this.get(principal, id);
  }

  /** Only a draft: from the first submission on it is part of the record. */
  async discard(principal: Principal, id: string): Promise<void> {
    const path = await this.edit(principal, id, async (tx, row, submission) => {
      if (submission.status !== 'DRAFT') {
        throw new SubmissionLockedException(
          submission.status as SubmissionStatus,
        );
      }
      await tx.achievement.update({
        where: { id },
        data: { deletedAt: new Date(), proofFilePath: null },
      });
      return row.proofFilePath;
    });
    if (path) await this.storage.deletePrivate(path);
  }

  async setProof(
    principal: Principal,
    id: string,
    file: Buffer | null,
  ): Promise<MyAchievementDto> {
    // Checked before the upload as well, so a refused change leaves no file behind.
    await this.edit(principal, id, () => Promise.resolve());
    const path =
      file &&
      (await this.storage.uploadPrivate(
        'achievement-proofs',
        file,
        MAX_PROOF_BYTES,
      ));
    let old: string | null;
    try {
      old = await this.edit(principal, id, async (tx, row) => {
        await tx.achievement.update({
          where: { id },
          data: { proofFilePath: path },
        });
        return row.proofFilePath;
      });
    } catch (error) {
      if (path) await this.storage.deletePrivate(path);
      throw error;
    }
    if (old) await this.storage.deletePrivate(old);
    return this.get(principal, id);
  }

  /** PRIV-04. Possible in every state, also long after approval. */
  async setVisibility(
    principal: Principal,
    id: string,
    isPublic: boolean,
  ): Promise<MyAchievementDto> {
    await this.owned(this.prisma, principal, id);
    await this.visibility.set(principal.memberId, id, isPublic);
    return this.get(principal, id);
  }

  private edit<T>(
    principal: Principal,
    id: string,
    change: (tx: Tx, row: AchievementRow, submission: Submission) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await this.owned(tx, principal, id);
      const submission = await this.workflow.lock(tx, { contentId: id });
      const status = submission.status as SubmissionStatus;
      if (!canAuthorEdit(status)) throw new SubmissionLockedException(status);
      return change(tx, await this.owned(tx, principal, id), submission);
    });
  }

  private async owned(
    client: Tx | PrismaService,
    { memberId }: Principal,
    id: string,
  ): Promise<AchievementRow> {
    const row = await client.achievement.findFirst({
      where: { id, memberId, deletedAt: null },
      include: WITH_CATEGORY,
    });
    if (!row) throw achievementNotFound();
    return row;
  }
}
