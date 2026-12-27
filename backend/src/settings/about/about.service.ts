import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { PublicReadCache } from '../public-read-cache.js';
import {
  ABOUT_ACTIVITIES,
  ABOUT_CONTENT_KEY,
  type AboutContent,
  aboutChanges,
  parseAboutContent,
} from './about-content.js';
import type {
  AboutContentDto,
  AdminAboutContentDto,
  UpdateAboutDto,
} from './about.dto.js';

/** The About page's editable content, one JSON setting (ABT-05, RD-20, ADR 0012). */
@Injectable()
export class AboutService {
  private readonly publicCache = new PublicReadCache(() => this.loadPublic());

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  getPublic(): Promise<AboutContentDto> {
    return this.publicCache.get();
  }

  async getForAdmin(): Promise<AdminAboutContentDto> {
    const row = await this.prisma.siteSetting.findUnique({
      where: { key: ABOUT_CONTENT_KEY },
      select: { value: true, updatedAt: true },
    });
    return {
      ...toDto(parseAboutContent(row?.value)),
      updatedAt: row?.updatedAt.toISOString() ?? null,
    };
  }

  /** Sanitises, then saves with one audit row naming only the changed parts. No change, no write. */
  async update(
    principal: Principal,
    dto: UpdateAboutDto,
  ): Promise<AdminAboutContentDto> {
    const next = parseAboutContent({
      ...dto,
      activities: Object.fromEntries(
        dto.activities.map(({ key, description }) => [key, description]),
      ),
    });

    await this.prisma.$transaction(async (tx) => {
      const row = await tx.siteSetting.findUnique({
        where: { key: ABOUT_CONTENT_KEY },
        select: { value: true },
      });
      const change = aboutChanges(parseAboutContent(row?.value), next);
      if (Object.keys(change.after).length === 0) return;

      await tx.siteSetting.upsert({
        where: { key: ABOUT_CONTENT_KEY },
        update: { value: next, updatedBy: principal.userId },
        create: {
          key: ABOUT_CONTENT_KEY,
          value: next,
          description: 'About page content.',
          updatedBy: principal.userId,
        },
      });
      await this.audit.record(
        {
          actor: { userId: principal.userId },
          action: row ? AuditAction.UPDATE : AuditAction.CREATE,
          entityType: AuditEntityType.SITE_SETTING,
          entityId: ABOUT_CONTENT_KEY,
          ...(row && { before: change.before }),
          after: change.after,
        },
        tx,
      );
    });

    this.publicCache.invalidate();
    return this.getForAdmin();
  }

  private async loadPublic(): Promise<AboutContentDto> {
    const row = await this.prisma.siteSetting.findUnique({
      where: { key: ABOUT_CONTENT_KEY },
      select: { value: true },
    });
    return toDto(parseAboutContent(row?.value));
  }
}

function toDto({ activities, ...sections }: AboutContent): AboutContentDto {
  return {
    ...sections,
    activities: ABOUT_ACTIVITIES.map(({ key, title }) => ({
      key,
      title,
      description: activities[key] ?? null,
    })),
  };
}
