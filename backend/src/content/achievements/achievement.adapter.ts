import { Injectable, type OnModuleInit } from '@nestjs/common';
import { ACHIEVEMENT_PUBLISH_PERMISSION } from '../../access-control/permission-codes.js';
import { AuditEntityType } from '../../audit/audit-actions.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { ContentAdapter, Tx } from '../../submissions/content-adapter.js';
import { ContentAdapters } from '../../submissions/content-adapters.service.js';
import type { SubmissionStatus } from '../../submissions/submission-status.js';

/** Achievements in the shared review workflow (ADR 0028 §3). */
@Injectable()
export class AchievementAdapter implements ContentAdapter, OnModuleInit {
  readonly type = 'ACHIEVEMENT';
  readonly domain = 'ACHIEVEMENTS';
  readonly publishPermission = ACHIEVEMENT_PUBLISH_PERMISSION;
  readonly auditEntity = AuditEntityType.ACHIEVEMENT;
  readonly noun = 'achievement';

  constructor(
    private readonly prisma: PrismaService,
    private readonly adapters: ContentAdapters,
  ) {}

  onModuleInit(): void {
    this.adapters.register(this);
  }

  async titles(ids: readonly string[]): Promise<Map<string, string>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.achievement.findMany({
      where: { id: { in: [...ids] }, deletedAt: null },
      select: { id: true, title: true },
    });
    return new Map(rows.map(({ id, title }) => [id, title]));
  }

  async idsMatching(search: string): Promise<string[]> {
    const rows = await this.prisma.achievement.findMany({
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
    change: { reviewedBy?: string; publishedAt?: Date | null },
  ): Promise<void> {
    await tx.achievement.update({ where: { id }, data: { status, ...change } });
  }
}
