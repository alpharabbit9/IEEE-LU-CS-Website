import { Injectable, type OnModuleInit } from '@nestjs/common';
import { PROJECT_PUBLISH_PERMISSION } from '../../access-control/permission-codes.js';
import { AuditEntityType } from '../../audit/audit-actions.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import type {
  ContentAdapter,
  ContentReview,
  Tx,
} from '../../submissions/content-adapter.js';
import { ContentAdapters } from '../../submissions/content-adapters.service.js';
import type { SubmissionStatus } from '../../submissions/submission-status.js';

/** Projects in the shared review workflow (ADR 0033). */
@Injectable()
export class ProjectAdapter implements ContentAdapter, OnModuleInit {
  readonly type = 'PROJECT';
  readonly domain = 'PROJECTS';
  readonly publishPermission = PROJECT_PUBLISH_PERMISSION;
  readonly auditEntity = AuditEntityType.PROJECT;
  readonly noun = 'project';

  constructor(
    private readonly prisma: PrismaService,
    private readonly adapters: ContentAdapters,
  ) {}

  onModuleInit(): void {
    this.adapters.register(this);
  }

  async titles(ids: readonly string[]): Promise<Map<string, string>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.project.findMany({
      where: { id: { in: [...ids] }, deletedAt: null },
      select: { id: true, title: true },
    });
    return new Map(rows.map(({ id, title }) => [id, title]));
  }

  async idsMatching(search: string): Promise<string[]> {
    const rows = await this.prisma.project.findMany({
      where: {
        deletedAt: null,
        title: { contains: search, mode: 'insensitive' },
      },
      select: { id: true },
    });
    return rows.map(({ id }) => id);
  }

  async assertComplete(tx: Tx, id: string): Promise<void> {
    const { startedAt, completedAt } = await tx.project.findUniqueOrThrow({
      where: { id },
      select: { startedAt: true, completedAt: true },
    });
    if (!startedAt && !completedAt) {
      throw invalidField('startedAt', 'Say when you worked on it.');
    }
  }

  async applyStatus(
    tx: Tx,
    id: string,
    status: SubmissionStatus,
    change: ContentReview,
  ): Promise<void> {
    await tx.project.update({
      where: { id },
      data: { status, ...change },
    });
  }
}
