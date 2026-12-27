import {
  FILTER,
  hrefWith,
  readOrNull,
  readQuery,
  slugToCode,
} from '@/lib/list-query';
import type { PublicationFilterOptions, PublicationList } from './types';

const ALLOWED = {
  type: FILTER.slug,
  year: FILTER.year,
  author: FILTER.slug,
  cursor: FILTER.cursor,
};
export type PublicationQuery = Record<keyof typeof ALLOWED, string>;

export const readPublicationQuery = (
  params: Record<string, string | string[] | undefined>,
): PublicationQuery => readQuery(params, ALLOWED);

export const publicationsHref = (query: Partial<PublicationQuery>): string =>
  hrefWith('/publications', query);

/** Never cached: a closed profile must vanish at once (PRIV-05). */
export const getPublications = (
  { type = '', ...query }: Partial<PublicationQuery>,
  limit = 12,
) =>
  readOrNull<PublicationList>(
    hrefWith('/publications', { ...query, type: slugToCode(type), limit }),
  );

export const getPublicationsOf = (slug: string) =>
  readOrNull<PublicationList>(
    `/members/${encodeURIComponent(slug)}/publications?limit=12`,
  );

export const getPublicationFilters = () =>
  readOrNull<PublicationFilterOptions>('/publications/filters');
