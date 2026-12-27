'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { refreshPublicSite } from '@/features/settings/actions/refresh-public-site';
import { browserApi } from '@/lib/api/browser-client';
import type { Organization, PositionList } from '../types';

const PATH = '/admin/organization';
export const COMMITTEE_MEMBERS = `${PATH}/member-options`;
const KEY = ['admin', 'organization'] as const;

export function useOrganization() {
  return useQuery({
    queryKey: [...KEY, 'lists'],
    queryFn: () => browserApi<Organization>(PATH),
  });
}

export interface PositionQuery {
  sessionId?: string;
  memberId?: string;
}

/** A committee, or the history of one member; either fits on one page. */
export function usePositions(query: PositionQuery) {
  const params = new URLSearchParams({ pageSize: '100', ...query });
  return useQuery({
    queryKey: [...KEY, 'positions', params.toString()],
    queryFn: () => browserApi<PositionList>(`${PATH}/positions?${params}`),
    placeholderData: keepPreviousData,
  });
}

interface CommitteeChange {
  path: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: object;
}

export function useChangeCommittee<T = unknown>() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method, body }: CommitteeChange) =>
      browserApi<T | null>(`${PATH}${path}`, { method, ...(body && { body }) }),
    onSuccess: () => refreshPublicSite('committee'),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}
