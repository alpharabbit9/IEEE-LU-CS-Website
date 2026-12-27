import { isDeepStrictEqual } from 'node:util';
import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PublicReadCache } from '../public-read-cache.js';
import {
  HOME_SECTION_KEYS,
  HOME_SECTIONS,
  HOME_SECTIONS_KEY,
  type HomeSectionKey,
  parseHiddenSections,
} from './home-sections.js';
import type {
  AdminHomeSectionsDto,
  HiddenSectionsDto,
  UpdateHomeSectionsDto,
} from './home-sections.dto.js';

/** Which sections Home shows (ADM-07, ADR 0038). */
@Injectable()
export class HomeSectionsService {
  private readonly publicCache = new PublicReadCache(async () => ({
    hidden: await this.hidden(),
  }));

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  getPublic(): Promise<HiddenSectionsDto> {
    return this.publicCache.get();
  }

  async getForAdmin(): Promise<AdminHomeSectionsDto> {
    const hidden = await this.hidden();
    return {
      sections: HOME_SECTIONS.map((section) => ({
        ...section,
        isVisible: !hidden.includes(section.key),
      })),
    };
  }

  /** One audit row, unless nothing changed. */
  async update(
    principal: Principal,
    dto: UpdateHomeSectionsDto,
  ): Promise<AdminHomeSectionsDto> {
    const next = HOME_SECTION_KEYS.filter((key) => dto.hidden.includes(key));
    await this.prisma.$transaction(async (tx) => {
      const before = await this.hidden(tx);
      if (isDeepStrictEqual(before, next)) return;
      const value = { hidden: next };
      await tx.siteSetting.upsert({
        where: { key: HOME_SECTIONS_KEY },
        update: { value, updatedBy: principal.userId },
        create: {
          key: HOME_SECTIONS_KEY,
          value,
          description: 'Sections of the Home page that are switched off.',
          updatedBy: principal.userId,
        },
      });
      await this.audit.record(
        {
          actor: { userId: principal.userId },
          action: AuditAction.UPDATE,
          entityType: AuditEntityType.SITE_SETTING,
          entityId: HOME_SECTIONS_KEY,
          before: { hidden: labels(before) },
          after: { hidden: labels(next) },
        },
        tx,
      );
    });
    this.publicCache.invalidate();
    return this.getForAdmin();
  }

  private async hidden(
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<HomeSectionKey[]> {
    const row = await client.siteSetting.findUnique({
      where: { key: HOME_SECTIONS_KEY },
      select: { value: true },
    });
    return parseHiddenSections(row?.value);
  }
}

const labels = (keys: readonly HomeSectionKey[]) =>
  HOME_SECTIONS.filter(({ key }) => keys.includes(key))
    .map(({ label }) => label)
    .join(', ') || 'None';
