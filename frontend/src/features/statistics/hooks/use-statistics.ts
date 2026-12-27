'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { browserApi } from '@/lib/api/browser-client';
import type { AdminStatistics, StatisticKey } from '../types';

const STATISTICS_QUERY = ['admin', 'statistics'] as const;
const PATH = '/admin/settings/statistics';

export function useStatistics() {
  return useQuery({
    queryKey: STATISTICS_QUERY,
    queryFn: () => browserApi<AdminStatistics>(PATH),
    // A background refetch must never replace a label somebody is writing.
    refetchOnWindowFocus: false,
  });
}

export function useSaveStatistics() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (items: { key: StatisticKey; label: string }[]) =>
      browserApi<AdminStatistics>(PATH, { method: 'PUT', body: { items } }),
    onSuccess: async (saved) => {
      client.setQueryData(STATISTICS_QUERY, saved);
      // The save itself succeeded; if the refresh fails the pages catch up within a minute.
      await refreshPublicSite('statistics').catch(() => undefined);
    },
  });
}
