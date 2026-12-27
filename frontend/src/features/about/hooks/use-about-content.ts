'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { browserApi } from '@/lib/api/browser-client';
import type { AboutInput, AdminAboutContent } from '../types';

const ABOUT_KEY = ['admin', 'about'] as const;
const PATH = '/admin/settings/about';

export function useAboutContent() {
  return useQuery({
    queryKey: ABOUT_KEY,
    queryFn: () => browserApi<AdminAboutContent>(PATH),
    // A background refetch must never replace text someone is in the middle of writing.
    refetchOnWindowFocus: false,
  });
}

export function useSaveAbout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: AboutInput) =>
      browserApi<AdminAboutContent>(PATH, { method: 'PUT', body }),
    onSuccess: async (saved) => {
      client.setQueryData(ABOUT_KEY, saved);
      // The save itself succeeded; if the refresh fails the page catches up within a minute.
      await refreshPublicSite('about').catch(() => undefined);
    },
  });
}
