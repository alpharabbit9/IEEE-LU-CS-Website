import { Injectable, type OnModuleInit } from '@nestjs/common';
import { PUBLICATION_PUBLISH_PERMISSION } from '../../access-control/permission-codes.js';
import { AuditEntityType } from '../../audit/audit-actions.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import type {
  ContentAdapter,
  ContentReview,
  Tx,
} from '../../submissions/content-adapter.js';
import { ContentAdapters } from '../../submissions/content-adapters.service.js';
import type { SubmissionStatus } from '../../submissions/submission-status.js';

/** Publications in the shared review workflow (ADR 0034). */
@Injectable()
export class PublicationAdapter implements ContentAdapter, OnModuleInit {
  readonly type = 'PUBLICATION';
  readonly domain = 'PUBLICATIONS';
  readonly publishPermission = PUBLICATION_PUBLISH_PERMISSION;
  readonly auditEntity = AuditEntityType.PUBLICATION;
  readonly noun = 'publication';

  constructor(
    private readonly prisma: PrismaService,
    private readonly adapters: ContentAdapters,
  ) {}

  onModuleInit(): void {
    this.adapters.register(this);
  }

  async titles(ids: readonly string[]): Promise<Map<string, string>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.publication.findMany({
      where: { id: { in: [...ids] }, deletedAt: null },
      select: { id: true, title: true },
    });
    return new Map(rows.map(({ id, title }) => [id, title]));
  }

  async idsMatching(search: string): Promise<string[]> {
    const rows = await this.prisma.publication.findMany({
      where: {
        deletedAt: null,
        title: { contains: search, mode: 'insensitive' },
      },
      select: { id: true },
    });
    return rows.map(({ id }) => id);
  }

  async applyStatus(
    tx: Tx,
    id: string,
    status: SubmissionStatus,
    change: ContentReview,
  ): Promise<void> {
    await tx.publication.update({
      where: { id },
      data: { status, ...change },
    });
  }
}
