import { cache } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import { FILTER, hrefWith, readOrNull, readQuery } from '@/lib/list-query';
import type { Album, AlbumList } from './types';

export const PAGE_ITEMS = 40;

export const readGalleryQuery = (
  params: Record<string, string | string[] | undefined>,
) => readQuery(params, { year: FILTER.year, cursor: FILTER.cursor });

export const getAlbums = (query: { year?: string; cursor?: string }) =>
  readOrNull<AlbumList>(hrefWith('/gallery', { ...query, limit: 24 }));

export const getAlbumYears = () => readOrNull<number[]>('/gallery/years');

/** `path` is `/gallery/<album>` or `/events/<event>/gallery`: the page and the API agree. */
export const getAlbum = cache(
  async (
    path: string,
    cursor = '',
  ): Promise<Album | 'missing' | 'unavailable'> => {
    try {
      return await apiRequest<Album>(
        hrefWith(path, { cursor, limit: PAGE_ITEMS }),
      );
    } catch (error) {
      return error instanceof ApiError && error.status === 404
        ? 'missing'
        : 'unavailable';
    }
  },
);
