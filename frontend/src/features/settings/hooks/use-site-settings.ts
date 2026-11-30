'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { refreshPublicSite } from '../actions/refresh-public-site';
import type { AdminSettingList } from '../types';

const SETTINGS_KEY = ['admin', 'settings'] as const;

export function useSiteSettings() {
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: () => browserApi<AdminSettingList>('/admin/settings'),
  });
}

/**
 * Saves the changed keys (`null` clears one). On success the list is replaced with the API's answer
 * and the public header and footer are refreshed (ADR 0010 §6).
 */
export function useUpdateSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (values: Record<string, string | null>) =>
      browserApi<AdminSettingList>('/admin/settings', {
        method: 'PATCH',
        body: { values },
      }),
    onSuccess: async (list) => {
      client.setQueryData(SETTINGS_KEY, list);
      // The save itself succeeded; if the refresh fails the public pages catch up within a minute.
      await refreshPublicSite('settings').catch(() => undefined);
    },
  });
}
