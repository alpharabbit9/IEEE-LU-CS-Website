import { Injectable } from '@nestjs/common';
import { AlbumLinksService } from '../../archive/gallery/links/album-links.service.js';
import { PartnerCardsService } from '../../archive/partners/partner-cards.service.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { chapterYearRange } from '../../common/dates.js';
import { decodeCursor, encodeCursor } from '../../common/http/cursor.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { MemberCardsService } from '../../members/member-cards.service.js';
import type { PublicEventsQueryDto } from '../dto/event-query.dto.js';
import type {
  EventFiltersDto,
  PublicEventDto,
  PublicEventListDto,
} from '../dto/event.dto.js';
import { CARD_SELECT, safeHtml, toCardDto } from '../event-record.js';
import { whereEventStatus } from '../event-status.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { eventNotFound } from '../events.errors.js';
import { PublicParticipantsService } from '../participations/public-participants.service.js';
import {
  REGISTRATION_SELECT,
  toPublicRegistration,
} from '../registrations/registration-state.js';

/** A draft or an archived event does not exist for the public. */
export const PUBLISHED = {
  publishedAt: { not: null },
  deletedAt: null,
} satisfies Prisma.EventWhereInput;

/** The public side of events (EVT-01..10). */
@Injectable()
export class PublicEventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly partners: PartnerCardsService,
    private readonly members: MemberCardsService,
    private readonly participants: PublicParticipantsService,
    private readonly albums: AlbumLinksService,
    private readonly clock: Clock,
  ) {}

  /** The next upcoming event comes first; every other list starts with the latest. */
  async list(query: PublicEventsQueryDto): Promise<PublicEventListDto> {
    const now = this.clock.now();
    const direction = query.status === 'UPCOMING' ? 'asc' : 'desc';
    const where: Prisma.EventWhereInput = {
      AND: [
        PUBLISHED,
        query.status ? whereEventStatus(now, query.status) : {},
        query.year ? { startAt: chapterYearRange(query.year) } : {},
        query.category ? { category: { slug: query.category } } : {},
      ],
    };
    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({
        where: query.cursor
          ? { AND: [where, after(query.cursor, direction)] }
          : where,
        select: CARD_SELECT,
        orderBy: [{ startAt: direction }, { id: direction }],
        take: query.limit + 1,
      }),
      this.prisma.event.count({ where }),
    ]);
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: page.map((row) => toCardDto(row, now)),
      nextCursor:
        last && rows.length > page.length
          ? encodeCursor({ value: last.startAt.toISOString(), id: last.id })
          : null,
      total,
    };
  }

  async filters(): Promise<EventFiltersDto> {
    const [years, categories] = await Promise.all([
      this.prisma.$queryRaw<{ year: number }[]>`
        SELECT DISTINCT extract(year FROM start_at AT TIME ZONE 'Asia/Dhaka')::int AS year
        FROM events WHERE published_at IS NOT NULL AND deleted_at IS NULL
        ORDER BY year DESC`,
      this.prisma.eventCategory.findMany({
        select: {
          slug: true,
          name: true,
          isActive: true,
          _count: { select: { events: { where: PUBLISHED } } },
        },
        orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      }),
    ]);
    return {
      years: years.map(({ year }) => year),
      categories: categories
        .filter(({ isActive, _count }) => isActive || _count.events > 0)
        .map(({ slug, name, _count }) => ({
          slug,
          name,
          eventCount: _count.events,
        })),
    };
  }

  async detail(slug: string): Promise<PublicEventDto> {
    const row = await this.prisma.event.findFirst({
      where: { slug, ...PUBLISHED },
      select: {
        ...CARD_SELECT,
        ...REGISTRATION_SELECT,
        id: true,
        showParticipants: true,
        description: true,
        onlineUrl: true,
        reportContent: true,
        reportFileUrl: true,
        speakers: { orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }] },
        partners: { select: { partnerId: true } },
      },
    });
    if (!row) throw eventNotFound();
    const now = this.clock.now();
    const [members, partners, participants, albumSlug] = await Promise.all([
      this.members.publicRefs(row.speakers.map(({ memberId }) => memberId)),
      this.partners.byIds(row.partners.map(({ partnerId }) => partnerId)),
      this.participants.of(row.id, row.showParticipants),
      this.albums.slugOfEvent(row.id),
    ]);
    return {
      ...toCardDto(row, now),
      description: safeHtml(row.description),
      onlineUrl: row.onlineUrl,
      speakers: row.speakers.map((speaker) => {
        const member = speaker.memberId ? members.get(speaker.memberId) : null;
        return {
          name: speaker.name,
          designation: speaker.designation,
          photoUrl: speaker.photoUrl ?? member?.photoUrl ?? null,
          profileUrl: speaker.profileUrl,
          memberSlug: member?.slug ?? null,
        };
      }),
      partners: partners.map(({ slug, name, type, logoUrl, website }) => ({
        slug,
        name,
        type,
        logoUrl,
        website,
      })),
      reportContent: safeHtml(row.reportContent),
      reportFileUrl: row.reportFileUrl,
      albumSlug,
      registration: toPublicRegistration(row, now),
      ...participants,
    };
  }
}

function after(
  cursor: string,
  direction: 'asc' | 'desc',
): Prisma.EventWhereInput {
  const { value, id } = decodeCursor(cursor);
  const startAt = new Date(value);
  if (Number.isNaN(startAt.getTime())) {
    throw invalidField('cursor', 'This page link is not valid.');
  }
  const beyond = direction === 'asc' ? 'gt' : 'lt';
  return {
    OR: [{ startAt: { [beyond]: startAt } }, { startAt, id: { [beyond]: id } }],
  };
}
