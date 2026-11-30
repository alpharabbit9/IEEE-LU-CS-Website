import { BadRequestException, Injectable } from '@nestjs/common';
import { AuditEntityType, AuditAction } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { ValidationDetail } from '../common/errors/validation-details.js';
import type { AdminSettingListDto } from './dto/admin-setting.dto.js';
import type { PublicSiteSettingsDto } from './dto/public-site-settings.dto.js';
import { PublicReadCache } from './public-read-cache.js';
import {
  checkSettingValue,
  findSettingDefinition,
  PUBLIC_SETTING_KEYS,
  SETTING_DEFINITIONS,
} from './settings-registry.js';

type SettingValues = Record<string, string | null>;

/**
 * Site settings (ADM-07, FOOT-01). Values are JSONB strings; only registry keys are read or
 * written, and the public read returns only keys the registry marks public.
 */
@Injectable()
export class SiteSettingsService {
  private readonly publicCache = new PublicReadCache(() => this.loadPublic());

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Cached until the next write (plan.md Phase 08). */
  getPublic(): Promise<PublicSiteSettingsDto> {
    return this.publicCache.get();
  }

  async listForAdmin(): Promise<AdminSettingListDto> {
    const rows = await this.prisma.siteSetting.findMany({
      where: { key: { in: SETTING_DEFINITIONS.map((d) => d.key) } },
      select: { key: true, value: true, updatedAt: true },
    });
    const byKey = new Map(rows.map((row) => [row.key, row]));

    return {
      items: SETTING_DEFINITIONS.map((d) => {
        const row = byKey.get(d.key);
        return {
          key: d.key,
          value: row ? asText(row.value) : null,
          description: d.description,
          kind: d.kind,
          maxLength: d.maxLength,
          isPublic: d.isPublic,
          isRequired: d.isRequired,
          updatedAt: row?.updatedAt.toISOString() ?? null,
        };
      }),
    };
  }

  /**
   * All-or-nothing: every value is validated before anything is written, then the changed keys are
   * written with one audit row each in a single transaction. Unchanged keys write nothing.
   */
  async update(
    principal: Principal,
    submitted: Record<string, unknown>,
  ): Promise<AdminSettingListDto> {
    const next = validateSubmission(submitted);

    await this.prisma.$transaction(async (tx) => {
      const current = await tx.siteSetting.findMany({
        where: { key: { in: Object.keys(next) } },
        select: { key: true, value: true },
      });
      const before = new Map(current.map((r) => [r.key, asText(r.value)]));

      for (const [key, value] of Object.entries(next)) {
        const previous = before.get(key) ?? null;
        if (previous === value) continue;

        if (value === null) {
          await tx.siteSetting.deleteMany({ where: { key } });
        } else {
          await tx.siteSetting.upsert({
            where: { key },
            update: { value, updatedBy: principal.userId },
            create: {
              key,
              value,
              description: findSettingDefinition(key)?.description,
              updatedBy: principal.userId,
            },
          });
        }

        await this.audit.record(
          {
            actor: { userId: principal.userId },
            action:
              previous === null
                ? AuditAction.CREATE
                : value === null
                  ? AuditAction.DELETE
                  : AuditAction.UPDATE,
            entityType: AuditEntityType.SITE_SETTING,
            entityId: key,
            ...(previous !== null && { before: { key, value: previous } }),
            ...(value !== null && { after: { key, value } }),
          },
          tx,
        );
      }
    });

    this.publicCache.invalidate();
    return this.listForAdmin();
  }

  private async loadPublic(): Promise<PublicSiteSettingsDto> {
    const rows = await this.prisma.siteSetting.findMany({
      where: { key: { in: [...PUBLIC_SETTING_KEYS] } },
      select: { key: true, value: true },
    });
    const byKey = new Map(rows.map((row) => [row.key, asText(row.value)]));
    const values: SettingValues = {};
    for (const key of PUBLIC_SETTING_KEYS) values[key] = byKey.get(key) ?? null;
    return { values };
  }
}

/** Every registry value is a string; anything else in the column is treated as unset. */
function asText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function validateSubmission(submitted: Record<string, unknown>): SettingValues {
  const details: ValidationDetail[] = [];
  const next: SettingValues = {};

  const entries = Object.entries(submitted);
  if (entries.length === 0) {
    details.push({
      field: 'values',
      messages: ['Provide at least one setting to change.'],
    });
  }

  for (const [key, raw] of entries) {
    const field = `values.${key}`;
    const definition = findSettingDefinition(key);
    if (!definition) {
      details.push({ field, messages: ['This setting does not exist.'] });
      continue;
    }
    const checked = checkSettingValue(definition, raw);
    if (checked.ok) next[key] = checked.value;
    else details.push({ field, messages: [checked.message] });
  }

  if (details.length > 0) {
    throw new BadRequestException({ message: 'Validation failed', details });
  }
  return next;
}
