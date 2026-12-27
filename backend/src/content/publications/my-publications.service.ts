import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { StorageService } from '../../storage/storage.service.js';
import { ContentEditingService } from '../../submissions/content-editing.service.js';
import { SubmissionWorkflowService } from '../../submissions/submission-workflow.service.js';
import { ContributorsService } from '../people/contributors.service.js';
import type { PublicationInputDto } from './dto/publication-input.dto.js';
import type { MyPublicationDto } from './dto/publication.dto.js';
import { toRecord } from './publication-record.js';
import { PublicationWriter } from './publication-writer.service.js';
import { PublicationAdapter } from './publication.adapter.js';

export const MAX_PDF_BYTES = 10 * 1024 * 1024;

/** The publications a member handed in themselves (PUB-01, SUB-03). */
@Injectable()
export class MyPublicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapter: PublicationAdapter,
    private readonly writer: PublicationWriter,
    private readonly people: ContributorsService,
    private readonly editing: ContentEditingService,
    private readonly workflow: SubmissionWorkflowService,
    private readonly storage: StorageService,
  ) {}

  async get(principal: Principal, id: string): Promise<MyPublicationDto> {
    const submission = await this.editing.mine(principal, this.adapter, id);
    const row = await this.writer.load(this.prisma, id);
    return {
      ...toRecord(row, await this.people.names(row.authors)),
      submissionId: submission.id,
      feedback: submission.feedback,
    };
  }

  async create(
    principal: Principal,
    dto: PublicationInputDto,
  ): Promise<MyPublicationDto> {
    const id = await this.prisma.$transaction(async (tx) => {
      const created = await this.writer.create(tx, dto, principal.userId);
      await this.workflow.open(
        tx,
        this.adapter,
        created,
        principal.memberId,
        principal,
      );
      return created;
    });
    return this.get(principal, id);
  }

  async update(
    principal: Principal,
    id: string,
    dto: PublicationInputDto,
  ): Promise<MyPublicationDto> {
    await this.editing.asAuthor(principal, this.adapter, id, async (tx) =>
      this.writer.save(tx, await this.writer.load(tx, id), dto, {
        newSlug: true,
      }),
    );
    return this.get(principal, id);
  }

  async discard(principal: Principal, id: string): Promise<void> {
    const pdf = await this.editing.discard(
      principal,
      this.adapter,
      id,
      async (tx) => {
        const { pdfUrl } = await this.writer.load(tx, id);
        await tx.publication.update({
          where: { id },
          data: { deletedAt: new Date(), ...withPdf(null) },
        });
        return pdfUrl;
      },
    );
    if (pdf) await this.storage.deletePrivate(pdf);
  }

  async setPdf(
    principal: Principal,
    id: string,
    file: Buffer | null,
  ): Promise<MyPublicationDto> {
    await this.editing.replaceFile(principal, this.adapter, id, {
      upload:
        file &&
        (() =>
          this.storage.uploadPrivatePdf('publications', file, MAX_PDF_BYTES)),
      swap: async (tx, path) => {
        const { pdfUrl } = await this.writer.load(tx, id);
        await tx.publication.update({ where: { id }, data: withPdf(path) });
        return pdfUrl;
      },
      remove: (path) => this.storage.deletePrivate(path),
    });
    return this.get(principal, id);
  }
}

/** Permission is given for one file; another file needs it again (PUB-04). */
const withPdf = (path: string | null) => ({
  pdfUrl: path,
  pdfRedistributionConfirmed: false,
});
