import { Injectable, type OnModuleInit } from '@nestjs/common';
import { POST_PUBLISH_PERMISSION } from '../../access-control/permission-codes.js';
import { AuditEntityType } from '../../audit/audit-actions.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { isEmptyArticle } from '../../common/rich-text/article.js';
import type {
  ContentAdapter,
  ContentReview,
  Tx,
} from '../../submissions/content-adapter.js';
import { ContentAdapters } from '../../submissions/content-adapters.service.js';
import type { SubmissionStatus } from '../../submissions/submission-status.js';

/** Posts in the shared review workflow (ADR 0032 §1). */
@Injectable()
export class PostAdapter implements ContentAdapter, OnModuleInit {
  readonly type = 'POST';
  readonly domain = 'POSTS';
  readonly publishPermission = POST_PUBLISH_PERMISSION;
  readonly auditEntity = AuditEntityType.POST;
  readonly noun = 'post';

  constructor(
    private readonly prisma: PrismaService,
    private readonly adapters: ContentAdapters,
  ) {}

  onModuleInit(): void {
    this.adapters.register(this);
  }

  async titles(ids: readonly string[]): Promise<Map<string, string>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.post.findMany({
      where: { id: { in: [...ids] }, deletedAt: null },
      select: { id: true, title: true },
    });
    return new Map(rows.map(({ id, title }) => [id, title]));
  }

  async idsMatching(search: string): Promise<string[]> {
    const rows = await this.prisma.post.findMany({
      where: {
        deletedAt: null,
        title: { contains: search, mode: 'insensitive' },
      },
      select: { id: true },
    });
    return rows.map(({ id }) => id);
  }

  async assertComplete(tx: Tx, id: string): Promise<void> {
    const { body } = await tx.post.findUniqueOrThrow({
      where: { id },
      select: { body: true },
    });
    if (isEmptyArticle(body)) {
      throw invalidField('body', 'Write something before you submit it.');
    }
  }

  async applyStatus(
    tx: Tx,
    id: string,
    status: SubmissionStatus,
    change: ContentReview,
  ): Promise<void> {
    const now = new Date();
    await tx.post.update({
      where: { id },
      data: {
        status,
        ...change,
        ...(status === 'SUBMITTED' && { submittedAt: now }),
        ...(change.reviewedBy && { reviewedAt: now }),
      },
    });
  }
}
