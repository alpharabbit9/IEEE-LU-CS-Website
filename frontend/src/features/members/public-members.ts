import { cache } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import type {
  AlumniFilterOptions,
  AlumniList,
  MemberDirectory,
  MemberFilterOptions,
  PublicMember,
} from './types';

export interface DirectoryQuery {
  search: string;
  department: string;
  batch: string;
  position: string;
  team: string;
  cursor: string;
}

function reader(params: Record<string, string | string[] | undefined>) {
  return (name: string, max: number) => {
    const value = params[name];
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
  };
}

/** Reads the filters out of the address; anything odd counts as "not set". */
export function readDirectoryQuery(
  params: Record<string, string | string[] | undefined>,
): DirectoryQuery {
  const one = reader(params);
  return {
    search: one('search', 100),
    department: one('department', 120),
    batch: one('batch', 60),
    position: one('position', 80),
    team: one('team', 80),
    cursor: one('cursor', 400),
  };
}

/** The address of a page of the directory; unset filters stay out of it. */
export function directoryHref(query: Partial<DirectoryQuery>): string {
  return withFilters('/members', query);
}

function withFilters(path: string, query: object): string {
  const params = new URLSearchParams(
    Object.entries(query).filter(([, value]) => value),
  ).toString();
  return params ? `${path}?${params}` : path;
}

/**
 * Null when the API cannot be reached. Never cached: a member who hides something must see it gone
 * at once (PRIV-05).
 */
export async function getDirectory(query: DirectoryQuery): Promise<{
  directory: MemberDirectory;
  filters: MemberFilterOptions;
} | null> {
  const params = directoryHref(query).slice('/members'.length);
  try {
    const [directory, filters] = await Promise.all([
      apiRequest<MemberDirectory>(`/members${params}`),
      apiRequest<MemberFilterOptions>('/members/directory/filters'),
    ]);
    return { directory, filters };
  } catch {
    return null;
  }
}

export interface AlumniQuery {
  search: string;
  session: string;
  position: string;
  cursor: string;
}

export function readAlumniQuery(
  params: Record<string, string | string[] | undefined>,
): AlumniQuery {
  const one = reader(params);
  return {
    search: one('search', 100),
    session: one('session', 20),
    position: one('position', 80),
    cursor: one('cursor', 400),
  };
}

export function alumniHref(query: Partial<AlumniQuery>): string {
  return withFilters('/alumni', query);
}

/** As `getDirectory`: null when the API cannot be reached, and never cached. */
export async function getAlumni(query: AlumniQuery): Promise<{
  alumni: AlumniList;
  filters: AlumniFilterOptions;
} | null> {
  try {
    const [alumni, filters] = await Promise.all([
      apiRequest<AlumniList>(alumniHref(query)),
      apiRequest<AlumniFilterOptions>('/alumni/filters'),
    ]);
    return { alumni, filters };
  } catch {
    return null;
  }
}

/** Shared by the page and its metadata within one request. */
export const getPublicMember = cache(
  async (slug: string): Promise<PublicMember | 'missing' | 'unavailable'> => {
    try {
      return await apiRequest<PublicMember>(
        `/members/${encodeURIComponent(slug)}`,
      );
    } catch (error) {
      return error instanceof ApiError && error.status === 404
        ? 'missing'
        : 'unavailable';
    }
  },
);
