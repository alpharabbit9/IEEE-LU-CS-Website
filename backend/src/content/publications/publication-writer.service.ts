import { Injectable, NotFoundException } from '@nestjs/common';
import { Clock } from '../../common/clock.js';
import { chapterToday, fromDateText, toDateText } from '../../common/dates.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { freeSlug } from '../../common/text/slug.js';
import type { Tx } from '../../submissions/content-adapter.js';
import { ContributorsService } from '../people/contributors.service.js';
import type { PublicationInputDto } from './dto/publication-input.dto.js';
import { FULL_PUBLICATION, type PublicationRow } from './publication-record.js';

export const publicationNotFound = () =>
  new NotFoundException('This publication does not exist.');

/** How a publication is written down, whoever does it: author or reviewer. */
@Injectable()
export class PublicationWriter {
  constructor(
    private readonly people: ContributorsService,
    private readonly clock: Clock,
  ) {}

  async load(tx: Tx, id: string): Promise<PublicationRow> {
    const row = await tx.publication.findFirst({
      where: { id, deletedAt: null },
      include: FULL_PUBLICATION,
    });
    if (!row) throw publicationNotFound();
    return row;
  }

  async create(
    tx: Tx,
    dto: PublicationInputDto,
    createdBy: string,
  ): Promise<string> {
    const { id } = await tx.publication.create({
      data: {
        ...(await this.columns(tx, dto)),
        slug: await this.slugFor(tx, dto.title),
        status: 'DRAFT',
        createdBy,
      },
    });
    await this.setAuthors(tx, id, dto);
    return id;
  }

  /** `newSlug` only while nobody but its author has seen it (IA-01). */
  async save(
    tx: Tx,
    before: PublicationRow,
    dto: PublicationInputDto,
    { newSlug = false } = {},
  ): Promise<PublicationRow> {
    const { id } = before;
    await tx.publication.update({
      where: { id },
      data: {
        ...(await this.columns(tx, dto)),
        ...(newSlug &&
          before.title !== dto.title && {
            slug: await this.slugFor(tx, dto.title, id),
          }),
      },
    });
    await this.setAuthors(
      tx,
      id,
      dto,
      before.authors.map(({ memberId }) => memberId),
    );
    return this.load(tx, id);
  }

  private async columns(tx: Tx, dto: PublicationInputDto) {
    const types = await tx.publicationType.count({ where: { id: dto.typeId } });
    if (types === 0) throw invalidField('typeId', 'Choose a type.');
    if (dto.publicationDate > toDateText(chapterToday(this.clock.now()))!) {
      throw invalidField('publicationDate', 'This date is in the future.');
    }
    return {
      title: dto.title,
      abstract: dto.abstract,
      publicationTypeId: dto.typeId,
      venue: dto.venue,
      publicationDate: fromDateText(dto.publicationDate),
      doi: dto.doi ?? null,
      xploreUrl: dto.xploreUrl ?? null,
    };
  }

  private async setAuthors(
    tx: Tx,
    publicationId: string,
    dto: PublicationInputDto,
    keptMembers: (string | null)[] = [],
  ): Promise<void> {
    const authors = await this.people.checked(
      'authors',
      dto.authors,
      keptMembers,
    );
    await tx.publicationAuthor.deleteMany({ where: { publicationId } });
    await tx.publicationAuthor.createMany({
      data: authors.map(({ memberId, externalName }, index) => ({
        publicationId,
        memberId,
        externalName,
        authorOrder: index + 1,
      })),
    });
  }

  private slugFor(tx: Tx, title: string, ownId?: string): Promise<string> {
    return freeSlug(title, 'publication', async (slug) => {
      const found = await tx.publication.findUnique({
        where: { slug },
        select: { id: true },
      });
      return found !== null && found.id !== ownId;
    });
  }
}
