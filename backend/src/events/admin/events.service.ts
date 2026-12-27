import { Injectable } from '@nestjs/common';
import { PartnerCardsService } from '../../archive/partners/partner-cards.service.js';
import { AuditAction } from '../../audit/audit-actions.js';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import { chapterYear } from '../../common/dates.js';
import {
  richTextToPlain,
  sanitizeRichText,
} from '../../common/rich-text/rich-text.js';
import { slugCandidate, slugify } from '../../common/text/slug.js';
import type { CreateEventDto, UpdateEventDto } from '../dto/event-input.dto.js';
import type { AdminEventDto } from '../dto/event.dto.js';
import { EventChangesService, type Tx } from '../event-changes.service.js';
import { eventSnapshot, RECORD_INCLUDE, toAdminDto } from '../event-record.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { eventNotFound } from '../events.errors.js';

/** Event administration (EVT-05, EVT-07, EVT-10). Access is checked by the controller's guards. */
@Injectable()
export class EventsService {
  constructor(
    private readonly changes: EventChangesService,
    private readonly partners: PartnerCardsService,
    private readonly clock: Clock,
  ) {}

  /** A new event is a draft until it is published. */
  create(principal: Principal, dto: CreateEventDto): Promise<AdminEventDto> {
    const { partnerIds = [], startAt, endAt, ...fields } = dto;
    const dates = { startAt: new Date(startAt), endAt: new Date(endAt) };
    assertDates(dates);
    return this.changes.transaction(async (tx) => {
      await assertCategory(tx, dto.categoryId);
      await this.assertPartners(partnerIds);
      // One creation at a time, so two events with one title cannot race for one slug.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('events.create'))`;
      const row = await tx.event.create({
        data: {
          ...fields,
          ...dates,
          ...cleanTexts(dto),
          slug: await freeSlug(tx, dto.title, dates.startAt),
          createdBy: principal.userId,
          updatedBy: principal.userId,
          partners: {
            create: partnerIds.map((partnerId) => ({ partnerId })),
          },
        },
        include: RECORD_INCLUDE,
      });
      await this.changes.record(tx, principal, AuditAction.CREATE, row, {
        after: eventSnapshot(row),
      });
      return toAdminDto(row, this.clock.now());
    });
  }

  /** The slug stays as it was issued, whatever happens to the title or the dates (IA-02). */
  async update(
    principal: Principal,
    id: string,
    dto: UpdateEventDto,
  ): Promise<AdminEventDto> {
    const { partnerIds, startAt, endAt, ...fields } = dto;
    const row = await this.changes.change(principal, id, async (tx, before) => {
      const dates = {
        startAt: startAt ? new Date(startAt) : before.startAt,
        endAt: endAt ? new Date(endAt) : before.endAt,
      };
      assertDates(dates);
      if (dto.categoryId && dto.categoryId !== before.categoryId) {
        await assertCategory(tx, dto.categoryId);
      }
      await tx.event.update({
        where: { id },
        data: { ...fields, ...dates, ...cleanTexts(dto) },
      });
      if (partnerIds) {
        const kept = new Set(before.partners.map((link) => link.partnerId));
        await this.assertPartners(partnerIds.filter((one) => !kept.has(one)));
        await tx.eventPartner.deleteMany({
          where: { eventId: id, partnerId: { notIn: partnerIds } },
        });
        await tx.eventPartner.createMany({
          data: partnerIds.map((partnerId) => ({ eventId: id, partnerId })),
          skipDuplicates: true,
        });
      }
    });
    return toAdminDto(row, this.clock.now());
  }

  publish(principal: Principal, id: string): Promise<AdminEventDto> {
    return this.setPublished(principal, id, this.clock.now());
  }

  unpublish(principal: Principal, id: string): Promise<AdminEventDto> {
    return this.setPublished(principal, id, null);
  }

  /** Repeating it changes nothing: the first publication date stays. */
  private async setPublished(
    principal: Principal,
    id: string,
    publishedAt: Date | null,
  ): Promise<AdminEventDto> {
    const row = await this.changes.transaction(async (tx) => {
      const current = await this.changes.lock(tx, id);
      if (current.deletedAt) throw eventNotFound();
      return Boolean(current.publishedAt) === Boolean(publishedAt)
        ? current
        : null;
    });
    if (row) return toAdminDto(row, this.clock.now());
    const changed = await this.changes.change(
      principal,
      id,
      (tx) => tx.event.update({ where: { id }, data: { publishedAt } }),
      publishedAt ? AuditAction.PUBLISH : AuditAction.UNPUBLISH,
    );
    return toAdminDto(changed, this.clock.now());
  }

  /** Hides the event everywhere; nothing is destroyed (ADM-05). */
  async archive(principal: Principal, id: string): Promise<void> {
    await this.changes.change(
      principal,
      id,
      (tx) =>
        tx.event.update({
          where: { id },
          data: { deletedAt: this.clock.now() },
        }),
      AuditAction.DELETE,
    );
  }

  /** Comes back as a draft, so nothing old goes public without a second look. */
  restore(principal: Principal, id: string): Promise<AdminEventDto> {
    return this.changes.transaction(async (tx) => {
      const before = await this.changes.lock(tx, id);
      if (!before.deletedAt) return toAdminDto(before, this.clock.now());
      const row = await tx.event.update({
        where: { id },
        data: {
          deletedAt: null,
          publishedAt: null,
          updatedBy: principal.userId,
        },
        include: RECORD_INCLUDE,
      });
      await this.changes.record(tx, principal, AuditAction.RESTORE, row, {});
      return toAdminDto(row, this.clock.now());
    });
  }

  private async assertPartners(ids: readonly string[]): Promise<void> {
    if ((await this.partners.byIds(ids)).length !== ids.length) {
      throw invalidField('partnerIds', 'One of these partners was removed.');
    }
  }
}

function assertDates({ startAt, endAt }: { startAt: Date; endAt: Date }): void {
  if (endAt < startAt) {
    throw invalidField('endAt', 'The end must not be before the start.');
  }
}

async function assertCategory(tx: Tx, id: string): Promise<void> {
  const category = await tx.eventCategory.findFirst({
    where: { id, isActive: true },
    select: { id: true },
  });
  if (!category) {
    throw invalidField('categoryId', 'Choose a category that is in use.');
  }
}

/** Markup without any words counts as "nothing written". */
function cleanTexts(
  dto: Pick<UpdateEventDto, 'description' | 'reportContent'>,
) {
  const clean = (html: string | null | undefined) => {
    if (!html) return html;
    const safe = sanitizeRichText(html);
    return richTextToPlain(safe) ? safe : null;
  };
  return {
    description: clean(dto.description),
    reportContent: clean(dto.reportContent),
  };
}

/** Title and starting year (IA-02). Archived events still hold theirs. */
async function freeSlug(tx: Tx, title: string, startAt: Date): Promise<string> {
  const year = chapterYear(startAt);
  const words = slugify(title, 'event');
  const base = words.endsWith(`-${year}`) ? words : `${words}-${year}`;
  for (let attempt = 1; ; attempt += 1) {
    const slug = slugCandidate(base, attempt);
    const taken = await tx.event.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!taken) return slug;
  }
}
