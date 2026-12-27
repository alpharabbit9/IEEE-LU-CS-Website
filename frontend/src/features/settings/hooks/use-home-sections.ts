'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { refreshPublicSite } from '../actions/refresh-public-site';
import type { AdminHomeSections, HomeSectionKey } from '../types';

const HOME_SECTIONS_QUERY = ['admin', 'home-sections'] as const;
const PATH = '/admin/settings/home-sections';

export function useHomeSections() {
  return useQuery({
    queryKey: HOME_SECTIONS_QUERY,
    queryFn: () => browserApi<AdminHomeSections>(PATH),
    // A background refetch must never undo a switch somebody has not saved yet.
    refetchOnWindowFocus: false,
  });
}

export function useSaveHomeSections() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (hidden: HomeSectionKey[]) =>
      browserApi<AdminHomeSections>(PATH, { method: 'PUT', body: { hidden } }),
    onSuccess: async (saved) => {
      client.setQueryData(HOME_SECTIONS_QUERY, saved);
      // The save itself succeeded; if the refresh fails Home catches up within a minute.
      await refreshPublicSite('settings').catch(() => undefined);
    },
  });
}
