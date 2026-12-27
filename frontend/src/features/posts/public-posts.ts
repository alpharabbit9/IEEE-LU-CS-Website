import { cache } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import type { PostFilterOptions, PostList, PublicPost } from './types';

export interface PostQuery {
  type: string;
  tag: string;
  cursor: string;
}

/** Reads the filters out of the address; anything odd counts as "not set". */
export function readPostQuery(
  params: Record<string, string | string[] | undefined>,
): PostQuery {
  const one = (name: string, valid: RegExp) => {
    const value = params[name];
    return typeof value === 'string' && valid.test(value) ? value : '';
  };
  return {
    type: one('type', /^[a-z-]{1,40}$/),
    tag: one('tag', /^[a-z0-9-]{1,100}$/),
    cursor: one('cursor', /^[\w-]{1,400}$/),
  };
}

export function postsHref(query: Partial<PostQuery>): string {
  const params = new URLSearchParams(
    Object.entries(query).filter(([, value]) => value),
  ).toString();
  return params ? `/posts?${params}` : '/posts';
}

/** `technical-article` in the address, `TECHNICAL_ARTICLE` in the API. */
export const typeSlug = (code: string): string =>
  code.toLowerCase().replaceAll('_', '-');

/** Null when the API cannot be reached. Never cached: a closed profile must vanish at once. */
export async function getPosts(
  { type = '', ...query }: Partial<PostQuery>,
  limit = 12,
): Promise<PostList | null> {
  const params = new URLSearchParams(postsHref(query).split('?')[1] ?? '');
  if (type) params.set('type', type.toUpperCase().replaceAll('-', '_'));
  params.set('limit', String(limit));
  try {
    return await apiRequest<PostList>(`/posts?${params}`);
  } catch {
    return null;
  }
}

export async function getPostsOf(slug: string): Promise<PostList | null> {
  try {
    return await apiRequest<PostList>(
      `/members/${encodeURIComponent(slug)}/posts?limit=6`,
    );
  } catch {
    return null;
  }
}

export async function getPostFilters(): Promise<PostFilterOptions | null> {
  try {
    return await apiRequest<PostFilterOptions>('/posts/filters');
  } catch {
    return null;
  }
}

/** Shared by the page and its metadata within one request. */
export const getPost = cache(
  async (slug: string): Promise<PublicPost | 'missing' | 'unavailable'> => {
    try {
      return await apiRequest<PublicPost>(`/posts/${encodeURIComponent(slug)}`);
    } catch (error) {
      return error instanceof ApiError && error.status === 404
        ? 'missing'
        : 'unavailable';
    }
  },
);
