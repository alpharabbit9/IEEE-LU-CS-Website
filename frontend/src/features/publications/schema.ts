import { z } from 'zod';
import { toPeople } from '@/features/members/components/people-field';
import type { Contributor } from '@/features/members/types';
import { chapterToday } from '@/lib/dates';
import type { PublicationRecord } from './types';

export const MAX_AUTHORS = 30;

/** PUB-01..03. The API checks again. */
export const publicationSchema = z.object({
  title: z.string().trim().min(3, 'Write the full title.'),
  abstract: z.string().trim().min(20, 'Add the abstract.'),
  typeId: z.string().min(1, 'Choose a type.'),
  venue: z.string().trim().min(2, 'Say where it appeared.'),
  publicationDate: z
    .string()
    .min(1, 'Choose the date.')
    .refine((date) => date <= chapterToday(), 'This date is in the future.'),
  doi: z
    .string()
    .trim()
    .refine(
      (doi) =>
        doi === '' ||
        /^((https?:\/\/)?(dx\.)?doi\.org\/|doi:\s*)?10\.\d{4,9}\/\S+$/i.test(
          doi,
        ),
      'A DOI looks like 10.1109/5.771073.',
    ),
  xploreUrl: z
    .string()
    .trim()
    .refine(
      (url) => url === '' || url.startsWith('https://ieeexplore.ieee.org/'),
      'Use an address on ieeexplore.ieee.org.',
    ),
  authors: z.custom<Contributor[]>(
    (authors) => Array.isArray(authors) && authors.length > 0,
    'Add at least one author.',
  ),
});

export type PublicationValues = z.infer<typeof publicationSchema>;

export const toValues = (
  from?: PublicationRecord,
  authors: Contributor[] = [],
): PublicationValues => ({
  title: from?.title ?? '',
  abstract: from?.abstract ?? '',
  typeId: from?.type.id ?? '',
  venue: from?.venue ?? '',
  publicationDate: from?.publicationDate ?? '',
  doi: from?.doi ?? '',
  xploreUrl: from?.xploreUrl ?? '',
  authors: from?.authors ?? authors,
});

/** An empty optional field is sent as "none". */
export const toBody = ({ authors, ...texts }: PublicationValues) => ({
  ...Object.fromEntries(
    Object.entries(texts).map(([name, value]) => [name, value || null]),
  ),
  authors: toPeople(authors),
});
