import type { Byline, Contributor } from '@/features/members/types';
import type { MyContent } from '@/features/submissions/hooks/use-content';
import type { SubmissionStatus } from '@/features/submissions/types';

export interface PublicationType {
  id: string;
  /** `JOURNAL`, `CONFERENCE`, … */
  code: string;
  name: string;
}

interface PublicationFacts {
  slug: string;
  title: string;
  abstract: string;
  venue: string;
  publicationDate: string;
  doi: string | null;
  xploreUrl: string | null;
  /** IEEE style, made by the API (PUB-05). */
  citation: string;
  hasPdf: boolean;
}

/** Backend `PublicPublicationDto`. */
export interface Publication extends PublicationFacts {
  type: { code: string; name: string };
  authors: Byline[];
}

export interface PublicationList {
  items: Publication[];
  nextCursor: string | null;
  total: number;
}

export interface PublicationFilterOptions {
  years: number[];
  types: { code: string; name: string }[];
  authors: { slug: string; name: string }[];
}

/** Backend `PublicationRecordDto`: for its author and for reviewers. */
export interface PublicationRecord extends PublicationFacts {
  id: string;
  type: PublicationType;
  authors: Contributor[];
  pdfRedistributionConfirmed: boolean;
  status: SubmissionStatus;
}

export type MyPublication = PublicationRecord & MyContent;
