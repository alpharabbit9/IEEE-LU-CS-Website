import { Injectable } from '@nestjs/common';
import { PartnerCardsService } from '../../archive/partners/partner-cards.service.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { chapterYearRange } from '../../common/dates.js';
import { MemberCardsService } from '../../members/member-cards.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  AdminEventsQueryDto,
  EVENT_SORTS,
  EVENT_VIEWS,
} from '../dto/event-query.dto.js';
import type {
  AdminEventDto,
  AdminEventListDto,
  EventOptionsDto,
  MemberOptionDto,
} from '../dto/event.dto.js';
import {
  CARD_SELECT,
  RECORD_INCLUDE,
  toAdminDto,
  toRowDto,
} from '../event-record.js';
import { whereEventStatus } from '../event-status.js';
import { eventNotFound } from '../events.errors.js';

const ORDER_BY: Record<
  (typeof EVENT_SORTS)[number],
  Prisma.EventOrderByWithRelationInput[]
> = {
  start_desc: [{ startAt: 'desc' }, { id: 'desc' }],
  start_asc: [{ startAt: 'asc' }, { id: 'asc' }],
  title: [{ title: 'asc' }, { id: 'asc' }],
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
};

const VIEWS: Record<(typeof EVENT_VIEWS)[number], Prisma.EventWhereInput> = {
  live: { deletedAt: null },
  draft: { deletedAt: null, publishedAt: null },
  published: { deletedAt: null, publishedAt: { not: null } },
  archived: { deletedAt: { not: null } },
};

/** Reads for the dashboard (ADM-03): drafts and archived events included. */
@Injectable()
export class AdminEventsQueryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly partners: PartnerCardsService,
    private readonly members: MemberCardsService,
    private readonly clock: Clock,
  ) {}

  async list(query: AdminEventsQueryDto): Promise<AdminEventListDto> {
    const now = this.clock.now();
    const where: Prisma.EventWhereInput = {
      AND: [
        VIEWS[query.view],
        query.status ? whereEventStatus(now, query.status) : {},
        query.year ? { startAt: chapterYearRange(query.year) } : {},
        query.categoryId ? { categoryId: query.categoryId } : {},
        query.search
          ? {
              OR: [
                { title: { contains: query.search, mode: 'insensitive' } },
                { venue: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {},
      ],
    };
    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        select: { ...CARD_SELECT, publishedAt: true, deletedAt: true },
        orderBy: ORDER_BY[query.sort],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.event.count({ where }),
    ]);
    return {
      items: rows.map((row) => toRowDto(row, now)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async get(id: string): Promise<AdminEventDto> {
    const row = await this.prisma.event.findUnique({
      where: { id },
      include: RECORD_INCLUDE,
    });
    if (!row) throw eventNotFound();
    return toAdminDto(row, this.clock.now());
  }

  async options(): Promise<EventOptionsDto> {
    const [partners, participationRoles] = await Promise.all([
      this.partners.all(),
      this.prisma.eventParticipationRole.findMany({
        where: { isActive: true },
        select: { code: true, name: true },
        orderBy: { displayOrder: 'asc' },
      }),
    ]);
    return {
      partners: partners.map(({ id, name }) => ({ id, name })),
      participationRoles,
    };
  }

  memberOptions(search: string): Promise<MemberOptionDto[]> {
    return this.members.options(search);
  }
}
