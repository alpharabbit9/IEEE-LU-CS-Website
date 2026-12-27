import { sanitizeRichText } from '../common/rich-text/rich-text.js';
import type { Prisma } from '../generated/prisma/client.js';
import type {
  AdminEventDto,
  AdminEventRowDto,
  PublicEventCardDto,
} from './dto/event.dto.js';
import { deriveEventStatus } from './event-status.js';
import { registrationFields } from './registrations/registration-fields.js';
import {
  REGISTRATION_SELECT,
  toAdminRegistration,
} from './registrations/registration-state.js';

export const CARD_SELECT = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  bannerUrl: true,
  startAt: true,
  endAt: true,
  venue: true,
  isOnline: true,
  category: { select: { slug: true, name: true } },
} satisfies Prisma.EventSelect;

export type CardRow = Prisma.EventGetPayload<{ select: typeof CARD_SELECT }>;

/** The whole record, as the dashboard shows it and as changes are compared. */
export const RECORD_INCLUDE = {
  category: { select: { slug: true, name: true } },
  speakers: { orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }] },
  partners: {
    select: { partnerId: true, partner: { select: { name: true } } },
    orderBy: { partner: { name: 'asc' } },
  },
  registrationFields: REGISTRATION_SELECT.registrationFields,
  _count: REGISTRATION_SELECT._count,
} satisfies Prisma.EventInclude;

export type EventRecord = Prisma.EventGetPayload<{
  include: typeof RECORD_INCLUDE;
}>;

export function toCardDto(row: CardRow, now: Date): PublicEventCardDto {
  return {
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    category: { slug: row.category.slug, name: row.category.name },
    bannerUrl: row.bannerUrl,
    startAt: row.startAt.toISOString(),
    endAt: row.endAt.toISOString(),
    venue: row.venue,
    isOnline: row.isOnline,
    status: deriveEventStatus(now, row),
  };
}

export function toRowDto(
  row: CardRow & { publishedAt: Date | null; deletedAt: Date | null },
  now: Date,
): AdminEventRowDto {
  return {
    ...toCardDto(row, now),
    id: row.id,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

export const safeHtml = (html: string | null) =>
  html === null ? null : sanitizeRichText(html);

export function toAdminDto(row: EventRecord, now: Date): AdminEventDto {
  return {
    ...toRowDto(row, now),
    categoryId: row.categoryId,
    description: safeHtml(row.description),
    onlineUrl: row.onlineUrl,
    reportContent: safeHtml(row.reportContent),
    reportFileUrl: row.reportFileUrl,
    partnerIds: row.partners.map(({ partnerId }) => partnerId),
    speakers: row.speakers.map((speaker) => ({
      id: speaker.id,
      memberId: speaker.memberId,
      name: speaker.name,
      designation: speaker.designation,
      photoUrl: speaker.photoUrl,
      profileUrl: speaker.profileUrl,
    })),
    registration: toAdminRegistration(row, now),
    showParticipants: row.showParticipants,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** What the audit log keeps: everything an admin can change, by name rather than by id. */
export function eventSnapshot(
  row: EventRecord,
): Record<string, Prisma.InputJsonValue | null> {
  return {
    title: row.title,
    summary: row.summary,
    description: row.description,
    category: row.category.name,
    startAt: row.startAt.toISOString(),
    endAt: row.endAt.toISOString(),
    venue: row.venue,
    isOnline: row.isOnline,
    onlineUrl: row.onlineUrl,
    bannerUrl: row.bannerUrl,
    reportContent: row.reportContent,
    reportFileUrl: row.reportFileUrl,
    partners: row.partners.map(({ partner }) => partner.name),
    speakers: row.speakers.map(({ name, designation, photoUrl, profileUrl }) =>
      [name, designation, profileUrl, photoUrl].filter(Boolean).join(', '),
    ),
    showParticipants: row.showParticipants,
    registrationEnabled: row.registrationEnabled,
    registrationOpenAt: row.registrationOpenAt?.toISOString() ?? null,
    registrationCloseAt: row.registrationCloseAt?.toISOString() ?? null,
    capacity: row.capacity,
    registrationFields: registrationFields(row.registrationFields)
      .filter(({ isEnabled }) => isEnabled)
      .map(({ key, isRequired }) => (isRequired ? `${key} (required)` : key)),
  };
}
