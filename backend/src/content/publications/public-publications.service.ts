import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { fromDateText, toDateText } from '../../common/dates.js';
import { decodeCursor, encodeCursor } from '../../common/http/cursor.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { MemberCardsService } from '../../members/member-cards.service.js';
import { StorageService } from '../../storage/storage.service.js';
import {
  ContributorsService,
  toPublicPerson,
} from '../people/contributors.service.js';
import { PDF_LINK_SECONDS } from './admin-publications.service.js';
import type { PublicationsQueryDto } from './dto/publication-input.dto.js';
import type {
  PdfLinkDto,
  PublicationFiltersDto,
  PublicationTypeDto,
  PublicPublicationDto,
  PublicPublicationListDto,
} from './dto/publication.dto.js';
import {
  describePublication,
  FULL_PUBLICATION,
  type PublicationRow,
} from './publication-record.js';
import { publicationNotFound } from './publication-writer.service.js';

const PUBLISHED = { status: 'APPROVED', deletedAt: null } as const;

/** Approved publications (PUB-01..05, MEM-12). Nothing else ever leaves here. */
@Injectable()
export class PublicPublicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cards: MemberCardsService,
    private readonly people: ContributorsService,
    private readonly storage: StorageService,
  ) {}

  async list(query: PublicationsQueryDto): Promise<PublicPublicationListDto> {
    const memberId = query.author && (await this.cards.idBySlug(query.author));
    if (query.author && !memberId) {
      return { items: [], nextCursor: null, total: 0 };
    }
    const where: Prisma.PublicationWhereInput = {
      ...PUBLISHED,
      ...(memberId && { authors: { some: { memberId } } }),
      ...(query.type && { type: { code: query.type } }),
      ...(query.year && {
        publicationDate: {
          gte: fromDateText(`${query.year}-01-01`),
          lte: fromDateText(`${query.year}-12-31`),
        },
      }),
    };
    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const [found, total] = await Promise.all([
      this.prisma.publication.findMany({
        where: cursor
          ? { AND: [where, before(fromDateText(cursor.value), cursor.id)] }
          : where,
        include: FULL_PUBLICATION,
        orderBy: [{ publicationDate: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      }),
      this.prisma.publication.count({ where }),
    ]);
    const rows = found.slice(0, query.limit);
    const last = rows.at(-1);
    return {
      items: await this.toPublic(rows),
      nextCursor:
        last && found.length > rows.length
          ? encodeCursor({
              value: toDateText(last.publicationDate)!,
              id: last.id,
            })
          : null,
      total,
    };
  }

  /** Only choices that lead to something. */
  async filters(): Promise<PublicationFiltersDto> {
    const [types, dates, authors] = await Promise.all([
      this.prisma.publicationType.findMany({
        where: { publications: { some: PUBLISHED } },
        select: { code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.publication.findMany({
        where: PUBLISHED,
        select: { publicationDate: true },
        distinct: ['publicationDate'],
      }),
      this.prisma.publicationAuthor.findMany({
        where: { memberId: { not: null }, publication: PUBLISHED },
        select: { memberId: true },
        distinct: ['memberId'],
      }),
    ]);
    const members = await this.cards.publicRefs(
      authors.map(({ memberId }) => memberId),
    );
    return {
      types,
      years: [
        ...new Set(
          dates.map(({ publicationDate }) => publicationDate.getUTCFullYear()),
        ),
      ].sort((a, b) => b - a),
      authors: [...members.values()]
        .map(({ slug, fullName }) => ({ slug, name: fullName }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }

  /** For the form. */
  types(): Promise<PublicationTypeDto[]> {
    return this.prisma.publicationType.findMany({
      select: { id: true, code: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  /** The same 404 for a PDF nobody may have as for one that is not there (PUB-04). */
  async pdfLink(slug: string): Promise<PdfLinkDto> {
    const row = await this.prisma.publication.findFirst({
      where: { slug, ...PUBLISHED, pdfRedistributionConfirmed: true },
      select: { pdfUrl: true },
    });
    if (!row?.pdfUrl) throw publicationNotFound();
    return {
      url: await this.storage.getSignedUrl(row.pdfUrl, PDF_LINK_SECONDS),
    };
  }

  private async toPublic(
    rows: readonly PublicationRow[],
  ): Promise<PublicPublicationDto[]> {
    const bylines = await this.people.bylines(
      rows.flatMap(({ authors }) => authors),
    );
    return rows.map((row) => {
      const authors = row.authors.map((one) => toPublicPerson(one, bylines));
      return {
        ...describePublication(
          row,
          authors.map(({ fullName }) => fullName),
        ),
        type: { code: row.type.code, name: row.type.name },
        hasPdf: row.pdfUrl !== null && row.pdfRedistributionConfirmed,
        authors,
      };
    });
  }
}

const before = (date: Date, id: string): Prisma.PublicationWhereInput => ({
  OR: [
    { publicationDate: { lt: date } },
    { publicationDate: date, id: { lt: id } },
  ],
});
