import { fromDateText, toDateText } from '../../common/dates.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { SubmissionStatus } from '../../submissions/submission-status.js';
import type { AchievementInputDto } from './dto/achievement-input.dto.js';
import type { AchievementRecordDto } from './dto/achievement.dto.js';

export const WITH_CATEGORY = {
  category: { select: { id: true, slug: true, name: true } },
  project: {
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      deletedAt: true,
    },
  },
} satisfies Prisma.AchievementInclude;

export type AchievementRow = Prisma.AchievementGetPayload<{
  include: typeof WITH_CATEGORY;
}>;

export const toRecord = (row: AchievementRow): AchievementRecordDto => ({
  id: row.id,
  memberId: row.memberId,
  title: row.title,
  category: row.category,
  rank: row.rank,
  issuer: row.issuer,
  eventName: row.eventName,
  achievementDate: toDateText(row.achievementDate)!,
  description: row.description,
  proofUrl: row.proofUrl,
  hasProofFile: row.proofFilePath !== null,
  project: row.project && { id: row.project.id, title: row.project.title },
  status: row.status as SubmissionStatus,
});

/** Columns from the form; an omitted optional field is an empty one. */
export const toColumns = (dto: AchievementInputDto) => ({
  title: dto.title,
  categoryId: dto.categoryId,
  rank: dto.rank ?? null,
  issuer: dto.issuer ?? null,
  eventName: dto.eventName ?? null,
  achievementDate: fromDateText(dto.achievementDate),
  description: dto.description ?? null,
  proofUrl: dto.proofUrl ?? null,
  projectId: dto.projectId ?? null,
});

/** For the audit log. The proof stays out of it: only whether there is one. */
export const toSnapshot = (row: AchievementRow) => ({
  title: row.title,
  category: row.category.name,
  rank: row.rank,
  issuer: row.issuer,
  eventName: row.eventName,
  achievementDate: toDateText(row.achievementDate),
  project: row.project?.title ?? null,
  description: row.description,
});
