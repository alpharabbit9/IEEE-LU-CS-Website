import { Injectable } from '@nestjs/common';
import { invalidField } from '../../common/errors/app-exceptions.js';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { StorageService } from '../../storage/storage.service.js';
import { ContentEditingService } from '../../submissions/content-editing.service.js';
import { ContributorsService } from '../people/contributors.service.js';
import type { PublicationInputDto } from './dto/publication-input.dto.js';
import type {
  PdfLinkDto,
  PublicationRecordDto,
} from './dto/publication.dto.js';
import { toRecord, toSnapshot } from './publication-record.js';
import {
  publicationNotFound,
  PublicationWriter,
} from './publication-writer.service.js';
import { PublicationAdapter } from './publication.adapter.js';

export const PDF_LINK_SECONDS = 300;

/** The reviewer's side: read, and correct before or after publishing (SUB-05). */
@Injectable()
export class AdminPublicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapter: PublicationAdapter,
    private readonly writer: PublicationWriter,
    private readonly people: ContributorsService,
    private readonly editing: ContentEditingService,
    private readonly storage: StorageService,
  ) {}

  async get(principal: Principal, id: string): Promise<PublicationRecordDto> {
    await this.editing.assertReviewable(principal, this.adapter, id);
    const row = await this.writer.load(this.prisma, id);
    return toRecord(row, await this.people.names(row.authors));
  }

  update(
    principal: Principal,
    id: string,
    dto: PublicationInputDto,
  ): Promise<PublicationRecordDto> {
    return this.editing.asReviewer(principal, this.adapter, id, async (tx) => {
      const before = await this.writer.load(tx, id);
      const row = await this.writer.save(tx, before, dto);
      const names = await this.people.names(row.authors);
      return {
        result: toRecord(row, names),
        before: toSnapshot(before, await this.people.names(before.authors)),
        after: toSnapshot(row, names),
        subject: row.title,
      };
    });
  }

  async pdfLink(principal: Principal, id: string): Promise<PdfLinkDto> {
    await this.editing.assertReviewable(principal, this.adapter, id);
    const { pdfUrl } = await this.writer.load(this.prisma, id);
    if (!pdfUrl) throw publicationNotFound();
    return { url: await this.storage.getSignedUrl(pdfUrl, PDF_LINK_SECONDS) };
  }

  /** Without this word of an admin nobody gets the PDF (PUB-04). */
  confirmPdf(
    principal: Principal,
    id: string,
    confirmed: boolean,
  ): Promise<PublicationRecordDto> {
    return this.editing.asReviewer(principal, this.adapter, id, async (tx) => {
      const before = await this.writer.load(tx, id);
      if (confirmed && !before.pdfUrl) {
        throw invalidField('confirmed', 'There is no PDF to share.');
      }
      await tx.publication.update({
        where: { id },
        data: { pdfRedistributionConfirmed: confirmed },
      });
      const row = await this.writer.load(tx, id);
      const names = await this.people.names(row.authors);
      return {
        result: toRecord(row, names),
        before: toSnapshot(before, names),
        after: toSnapshot(row, names),
        subject: row.title,
      };
    });
  }
}
