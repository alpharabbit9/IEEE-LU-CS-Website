import { isDeepStrictEqual } from 'node:util';
import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import type { Principal } from '../auth/principal.js';
import { Clock } from '../common/clock.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { AchievementRefsService } from '../content/achievements/achievement-refs.service.js';
import { ProjectRefsService } from '../content/projects/project-refs.service.js';
import { PublicationRefsService } from '../content/publications/publication-refs.service.js';
import { EventRefsService } from '../events/event-refs.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { MemberCardsService } from '../members/member-cards.service.js';
import { PublicReadCache } from '../settings/public-read-cache.js';
import {
  parseStatistics,
  STATISTICS,
  STATISTICS_KEY,
  type StatisticChoice,
  type StatisticKey,
} from './statistics-config.js';
import { StatisticsSignal } from './statistics-signal.js';
import type {
  AdminStatisticsDto,
  PublicStatisticsDto,
  StatisticDto,
  UpdateStatisticsDto,
} from './statistics.dto.js';

/** Catches what no service reports, such as a change made directly in the database. */
export const STATISTICS_MAX_AGE_MS = 5 * 60_000;

type Counts = Record<StatisticKey, number>;

/** The impact numbers of Home and About, counted from the records (HOME-04, ABT-04, ADR 0037). */
@Injectable()
export class StatisticsService {
  private readonly cache = new PublicReadCache(() => this.load());
  private loadedAt = 0;
  private version = -1;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
    private readonly signal: StatisticsSignal,
    private readonly members: MemberCardsService,
    private readonly events: EventRefsService,
    private readonly projects: ProjectRefsService,
    private readonly publications: PublicationRefsService,
    private readonly achievements: AchievementRefsService,
  ) {}

  /** No query at all while nothing changed and the numbers are fresh (HOME-13). */
  getPublic(): Promise<PublicStatisticsDto> {
    const now = this.clock.now().getTime();
    if (
      this.version !== this.signal.version ||
      now - this.loadedAt >= STATISTICS_MAX_AGE_MS
    ) {
      this.cache.invalidate();
      this.version = this.signal.version;
      this.loadedAt = now;
    }
    return this.cache.get();
  }

  async getForAdmin(): Promise<AdminStatisticsDto> {
    const [choice, counts] = await Promise.all([this.choice(), this.count()]);
    const shown = withValues(choice, counts);
    return {
      shown,
      hidden: withValues(
        STATISTICS.filter(({ key }) => !choice.some((one) => one.key === key)),
        counts,
      ),
    };
  }

  /** One audit row, unless nothing changed. */
  async update(
    principal: Principal,
    { items }: UpdateStatisticsDto,
  ): Promise<AdminStatisticsDto> {
    const next = items.map(({ key, label }) => ({ key, label }));
    await this.prisma.$transaction(async (tx) => {
      const before = await this.choice(tx);
      if (isDeepStrictEqual(before, next)) return;
      await tx.siteSetting.upsert({
        where: { key: STATISTICS_KEY },
        update: { value: next, updatedBy: principal.userId },
        create: {
          key: STATISTICS_KEY,
          value: next,
          description: 'Impact numbers on Home and About.',
          updatedBy: principal.userId,
        },
      });
      await this.audit.record(
        {
          actor: { userId: principal.userId },
          action: AuditAction.UPDATE,
          entityType: AuditEntityType.SITE_SETTING,
          entityId: STATISTICS_KEY,
          before: { shown: labels(before) },
          after: { shown: labels(next) },
        },
        tx,
      );
    });
    this.signal.invalidate();
    return this.getForAdmin();
  }

  private async load(): Promise<PublicStatisticsDto> {
    const [choice, counts] = await Promise.all([this.choice(), this.count()]);
    return { items: withValues(choice, counts) };
  }

  private async choice(
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<StatisticChoice[]> {
    const row = await client.siteSetting.findUnique({
      where: { key: STATISTICS_KEY },
      select: { value: true },
    });
    return parseStatistics(row?.value);
  }

  /** Each module counts its own records by its own rule of what is public. */
  private async count(): Promise<Counts> {
    const [members, events, projects, publications, achievements] =
      await Promise.all([
        this.members.countActive(),
        this.events.countPublished(),
        this.projects.countPublished(),
        this.publications.countPublished(),
        this.achievements.countPublished(),
      ]);
    return {
      MEMBERS: members,
      EVENTS: events.all,
      WORKSHOPS: events.workshops,
      PROJECTS: projects,
      PUBLICATIONS: publications,
      ACHIEVEMENTS: achievements,
    };
  }
}

const withValues = (
  choice: readonly StatisticChoice[],
  counts: Counts,
): StatisticDto[] =>
  choice.map(({ key, label }) => ({ key, label, value: counts[key] }));

const labels = (choice: readonly StatisticChoice[]) =>
  choice.map(({ label }) => label).join(', ');
