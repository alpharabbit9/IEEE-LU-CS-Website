import { toDateText } from '../../common/dates.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { SubmissionStatus } from '../../submissions/submission-status.js';
import type { PublicationRecordDto } from './dto/publication.dto.js';
import { ieeeCitation } from './ieee-citation.js';

export const FULL_PUBLICATION = {
  type: { select: { id: true, code: true, name: true } },
  authors: {
    select: { memberId: true, externalName: true },
    orderBy: { authorOrder: 'asc' },
  },
} satisfies Prisma.PublicationInclude;

export type PublicationRow = Prisma.PublicationGetPayload<{
  include: typeof FULL_PUBLICATION;
}>;

/** What the form, the review and the page have in common. `names` in the order of the authors. */
export const describePublication = (
  row: PublicationRow,
  names: readonly string[],
) => {
  const facts = {
    title: row.title,
    venue: row.venue,
    publicationDate: toDateText(row.publicationDate)!,
    doi: row.doi,
  };
  return {
    ...facts,
    slug: row.slug,
    abstract: row.abstract,
    xploreUrl: row.xploreUrl,
    citation: ieeeCitation({ ...facts, type: row.type.code, authors: names }),
  };
};

export const toRecord = (
  row: PublicationRow,
  names: readonly string[],
): PublicationRecordDto => ({
  ...describePublication(row, names),
  id: row.id,
  type: row.type,
  hasPdf: row.pdfUrl !== null,
  pdfRedistributionConfirmed: row.pdfRedistributionConfirmed,
  authors: row.authors.map(({ memberId }, index) => ({
    memberId,
    name: names[index],
  })),
  status: row.status as SubmissionStatus,
});

/** For the audit log. */
export const toSnapshot = (row: PublicationRow, names: readonly string[]) => ({
  title: row.title,
  abstract: row.abstract,
  type: row.type.name,
  venue: row.venue,
  publicationDate: toDateText(row.publicationDate),
  doi: row.doi,
  xploreUrl: row.xploreUrl,
  authors: names.join(', '),
  pdfRedistributionConfirmed: row.pdfRedistributionConfirmed,
});
