'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { browserApi } from '@/lib/api/browser-client';
import type {
  AdminPartner,
  AdminPartnerList,
  PartnerFilters,
  PartnerGroup,
  PartnerInput,
} from '../types';

const PATH = '/admin/partners';
const PARTNERS_KEY = ['admin', 'partners'] as const;
export const PARTNERS_PAGE_SIZE = 20;

export function usePartners(
  group: PartnerGroup,
  filters: PartnerFilters,
  page: number,
) {
  const query = new URLSearchParams({
    group,
    sort: filters.sort,
    page: String(page),
    pageSize: String(PARTNERS_PAGE_SIZE),
  });
  for (const name of ['search', 'type', 'status'] as const) {
    if (filters[name]) query.set(name, filters[name]);
  }
  return useQuery({
    queryKey: [...PARTNERS_KEY, query.toString()],
    queryFn: () => browserApi<AdminPartnerList>(`${PATH}?${query}`),
    placeholderData: keepPreviousData,
  });
}

export type PartnerChange =
  | { kind: 'create'; body: PartnerInput }
  | { kind: 'update'; id: string; body: Partial<PartnerInput> }
  | { kind: 'move'; id: string; direction: 'up' | 'down' }
  | { kind: 'archive' | 'remove' | 'restore' | 'remove-logo'; id: string }
  | { kind: 'logo'; id: string; file: File };

function send(change: PartnerChange): Promise<AdminPartner | null> {
  switch (change.kind) {
    case 'create':
      return browserApi(PATH, { method: 'POST', body: change.body });
    case 'update':
      return browserApi(`${PATH}/${change.id}`, {
        method: 'PATCH',
        body: change.body,
      });
    case 'move':
      return browserApi(`${PATH}/${change.id}/move`, {
        method: 'POST',
        body: { direction: change.direction },
      });
    case 'archive':
      return browserApi(`${PATH}/${change.id}/archive`, {
        method: 'POST',
        body: {},
      });
    case 'remove':
      return browserApi(`${PATH}/${change.id}`, { method: 'DELETE' });
    case 'restore':
      return browserApi(`${PATH}/${change.id}/restore`, { method: 'POST' });
    case 'remove-logo':
      return browserApi(`${PATH}/${change.id}/logo`, { method: 'DELETE' });
    case 'logo': {
      const body = new FormData();
      body.set('file', change.file);
      return browserApi(`${PATH}/${change.id}/logo`, { method: 'POST', body });
    }
  }
}

/** Every change to a partner. Afterwards the tables and the public pages are up to date. */
export function useChangePartner() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    // Also after a failure: "already removed" means the table on screen is out of date.
    onSettled: () => client.invalidateQueries({ queryKey: PARTNERS_KEY }),
    onSuccess: async () => {
      // The change itself is saved; if the refresh fails the page catches up within a minute.
      await refreshPublicSite('partners').catch(() => undefined);
    },
  });
}
