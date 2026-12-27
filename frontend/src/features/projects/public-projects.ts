import { FILTER, hrefWith, readOrNull, readQuery } from '@/lib/list-query';
import type { ProjectFilterOptions, ProjectList } from './types';

const ALLOWED = {
  category: FILTER.slug,
  year: FILTER.year,
  member: FILTER.slug,
  cursor: FILTER.cursor,
};
export type ProjectQuery = Record<keyof typeof ALLOWED, string>;

export const readProjectQuery = (
  params: Record<string, string | string[] | undefined>,
): ProjectQuery => readQuery(params, ALLOWED);

export const projectsHref = (query: Partial<ProjectQuery>): string =>
  hrefWith('/innovations', query);

/** There is no page per project (NC-14): the way to one is the list of somebody in its team. */
export const projectHref = (slug: string, member: string): string =>
  `${projectsHref({ member })}#${slug}`;

/** Never cached: a closed profile must vanish at once (PRIV-05). */
export const getProjects = (query: Partial<ProjectQuery>, limit = 12) =>
  readOrNull<ProjectList>(hrefWith('/projects', { ...query, limit }));

export const getProjectsOf = (slug: string) =>
  readOrNull<ProjectList>(
    `/members/${encodeURIComponent(slug)}/projects?limit=12`,
  );

export const getProjectFilters = () =>
  readOrNull<ProjectFilterOptions>('/projects/filters');
