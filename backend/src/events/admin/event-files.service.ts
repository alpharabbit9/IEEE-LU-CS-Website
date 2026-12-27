import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { StorageService } from '../../storage/storage.service.js';
import type { AdminEventDto } from '../dto/event.dto.js';
import { EventChangesService, type Tx } from '../event-changes.service.js';
import { type EventRecord, toAdminDto } from '../event-record.js';
import { eventNotFound } from '../events.errors.js';

export const MAX_BANNER_BYTES = 6 * 1024 * 1024;
export const MAX_REPORT_BYTES = 10 * 1024 * 1024;

interface FileColumn {
  current: (event: EventRecord) => string | null;
  save: (tx: Tx, url: string | null) => Promise<unknown>;
}

/** Banner, report PDF and speaker photos: public files, chosen by path only on the server. */
@Injectable()
export class EventFilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: EventChangesService,
    private readonly storage: StorageService,
    private readonly clock: Clock,
  ) {}

  setBanner(
    principal: Principal,
    id: string,
    file: Buffer | null,
  ): Promise<AdminEventDto> {
    return this.replace(principal, id, 'image', file, {
      current: (event) => event.bannerUrl,
      save: (tx, bannerUrl) =>
        tx.event.update({ where: { id }, data: { bannerUrl } }),
    });
  }

  setReport(
    principal: Principal,
    id: string,
    file: Buffer | null,
  ): Promise<AdminEventDto> {
    return this.replace(principal, id, 'pdf', file, {
      current: (event) => event.reportFileUrl,
      save: (tx, reportFileUrl) =>
        tx.event.update({ where: { id }, data: { reportFileUrl } }),
    });
  }

  /** New file, then the row, then the old file: at every point the row names a file that exists. */
  async replace(
    principal: Principal,
    eventId: string,
    kind: 'image' | 'pdf',
    file: Buffer | null,
    column: FileColumn,
  ): Promise<AdminEventDto> {
    let url: string | null = null;
    if (file) {
      const event = await this.prisma.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: { id: true },
      });
      if (!event) throw eventNotFound();
      const stored =
        kind === 'pdf'
          ? await this.storage.uploadPdf('events', file, MAX_REPORT_BYTES)
          : await this.storage.uploadImage('events', file, MAX_BANNER_BYTES);
      url = stored.url;
    }
    let previous: string | null = null;
    try {
      const row = await this.changes.change(principal, eventId, (tx, event) => {
        previous = column.current(event);
        return column.save(tx, url);
      });
      await this.discard(previous);
      return toAdminDto(row, this.clock.now());
    } catch (error) {
      await this.discard(url);
      throw error;
    }
  }

  async discard(url: string | null): Promise<void> {
    if (url) await this.storage.deleteByUrl(url);
  }
}
