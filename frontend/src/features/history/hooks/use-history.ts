'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import type { EntryInput } from '../schemas';
import type { AdminEntry, AdminEntryList } from '../types';

export const HISTORY_API = '/admin/history';
const HISTORY_KEY = ['admin', 'history'] as const;

export interface EntriesQuery {
  search: string;
  sort: 'newest' | 'oldest';
  removed: boolean;
  page: number;
}

export function useEntries({ search, sort, removed, page }: EntriesQuery) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: '20',
    sort,
  });
  if (search.trim()) query.set('search', search.trim());
  if (removed) query.set('removed', 'true');
  return useQuery({
    queryKey: [...HISTORY_KEY, query.toString()],
    queryFn: () => browserApi<AdminEntryList>(`${HISTORY_API}?${query}`),
    placeholderData: keepPreviousData,
  });
}

export type EntryChange =
  | { kind: 'create'; body: EntryInput }
  | { kind: 'update'; id: string; body: EntryInput }
  | { kind: 'image'; id: string; file: File }
  | { kind: 'remove-image' | 'remove' | 'restore'; id: string };

function send(change: EntryChange): Promise<AdminEntry | null> {
  if (change.kind === 'create') {
    return browserApi(HISTORY_API, { method: 'POST', body: change.body });
  }
  const path = `${HISTORY_API}/${change.id}`;
  switch (change.kind) {
    case 'update':
      return browserApi(path, { method: 'PATCH', body: change.body });
    case 'image': {
      const body = new FormData();
      body.set('file', change.file);
      return browserApi(`${path}/image`, { method: 'POST', body });
    }
    case 'remove-image':
      return browserApi(`${path}/image`, { method: 'DELETE' });
    case 'remove':
      return browserApi(path, { method: 'DELETE' });
    case 'restore':
      return browserApi(`${path}/restore`, { method: 'POST' });
  }
}

/** Every change to the timeline. The public page is always fresh, so only the table is reloaded. */
export function useChangeHistory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSettled: () => client.invalidateQueries({ queryKey: HISTORY_KEY }),
  });
}
