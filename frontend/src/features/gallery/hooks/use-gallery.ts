'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { browserApi } from '@/lib/api/browser-client';
import type { AlbumInput } from '../schemas';
import type { AdminAlbum, AdminAlbumList, AdminItem } from '../types';

export const GALLERY_API = '/admin/gallery';
const ALBUMS_KEY = ['admin', 'gallery'] as const;

export interface AlbumsQuery {
  search: string;
  year: string;
  removed: boolean;
  page: number;
}

export function useAlbums({ search, year, removed, page }: AlbumsQuery) {
  const query = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (search.trim()) query.set('search', search.trim());
  if (year) query.set('year', year);
  if (removed) query.set('removed', 'true');
  return useQuery({
    queryKey: [...ALBUMS_KEY, 'list', query.toString()],
    queryFn: () => browserApi<AdminAlbumList>(`${GALLERY_API}/albums?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function useAlbum(id: string) {
  return useQuery({
    queryKey: [...ALBUMS_KEY, id],
    queryFn: () => browserApi<AdminAlbum>(`${GALLERY_API}/albums/${id}`),
  });
}

/** The album pages are always fresh; event pages are cached and name their album. */
export function useRefreshGallery() {
  const client = useQueryClient();
  return async () => {
    await client.invalidateQueries({ queryKey: ALBUMS_KEY });
    await refreshPublicSite('events').catch(() => undefined);
  };
}

export type GalleryChange =
  | { kind: 'create'; body: AlbumInput }
  | { kind: 'update'; id: string; body: AlbumInput }
  | { kind: 'remove' | 'restore'; id: string }
  | { kind: 'cover'; id: string; itemId: string | null }
  | { kind: 'order'; id: string; itemIds: string[] }
  | { kind: 'video'; id: string; body: { url: string; caption: string | null } }
  | {
      kind: 'item';
      itemId: string;
      body: Partial<Pick<AdminItem, 'altText' | 'caption' | 'takenAt'>>;
    }
  | { kind: 'remove-item'; itemId: string };

function send(change: GalleryChange): Promise<unknown> {
  const albums = `${GALLERY_API}/albums`;
  switch (change.kind) {
    case 'create':
      return browserApi(albums, { method: 'POST', body: change.body });
    case 'update':
      return browserApi(`${albums}/${change.id}`, {
        method: 'PATCH',
        body: change.body,
      });
    case 'remove':
      return browserApi(`${albums}/${change.id}`, { method: 'DELETE' });
    case 'restore':
      return browserApi(`${albums}/${change.id}/restore`, { method: 'POST' });
    case 'cover':
      return browserApi(`${albums}/${change.id}/cover`, {
        method: 'PUT',
        body: { itemId: change.itemId },
      });
    case 'order':
      return browserApi(`${albums}/${change.id}/order`, {
        method: 'PUT',
        body: { itemIds: change.itemIds },
      });
    case 'video':
      return browserApi(`${albums}/${change.id}/videos`, {
        method: 'POST',
        body: change.body,
      });
    case 'item':
      return browserApi(`${GALLERY_API}/items/${change.itemId}`, {
        method: 'PATCH',
        body: change.body,
      });
    case 'remove-item':
      return browserApi(`${GALLERY_API}/items/${change.itemId}`, {
        method: 'DELETE',
      });
  }
}

/** Every change but an upload. */
export function useChangeGallery() {
  const refresh = useRefreshGallery();
  return useMutation({ mutationFn: send, onSettled: refresh });
}
