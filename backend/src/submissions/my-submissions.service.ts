import { Injectable } from '@nestjs/common';
import type { Principal } from '../auth/principal.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { ContentType } from './content-adapter.js';
import { ContentAdapters } from './content-adapters.service.js';
import type { MySubmissionDto } from './dto/submission.dto.js';
import type { SubmissionStatus } from './submission-status.js';
import { SubmissionWorkflowService } from './submission-workflow.service.js';
import { submissionNotFound } from './submissions.errors.js';

/** The author's side of the workflow. The member id always comes from the signed-in principal. */
@Injectable()
export class MySubmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapters: ContentAdapters,
    private readonly workflow: SubmissionWorkflowService,
  ) {}

  async list({ memberId }: Principal): Promise<MySubmissionDto[]> {
    const rows = await this.prisma.submission.findMany({
      where: { authorMemberId: memberId },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    });
    const titles = await this.adapters.titles(rows);
    return rows.flatMap((row) => {
      const title = titles.get(row.contentId);
      // A draft the author deleted.
      if (title === undefined) return [];
      return [
        {
          id: row.id,
          contentType: row.contentType as ContentType,
          contentId: row.contentId,
          title,
          status: row.status as SubmissionStatus,
          feedback: row.feedback,
          submittedAt: row.submittedAt?.toISOString() ?? null,
          updatedAt: row.updatedAt.toISOString(),
        },
      ];
    });
  }

  submit(principal: Principal, id: string): Promise<void> {
    return this.workflow.move(principal, id, 'SUBMITTED', (submission) => {
      if (submission.authorMemberId !== principal.memberId) {
        throw submissionNotFound();
      }
    });
  }
}
