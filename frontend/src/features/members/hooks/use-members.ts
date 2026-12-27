'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import type {
  AdminMember,
  AdminMemberList,
  MemberFilterOptions,
  MemberQuery,
} from '../types';

const PATH = '/admin/members';
const KEY = ['admin', 'members'] as const;
export const MEMBERS_PAGE_SIZE = 20;

export function useMembers(query: MemberQuery) {
  const params = new URLSearchParams({ pageSize: String(MEMBERS_PAGE_SIZE) });
  for (const [name, value] of Object.entries(query)) {
    if (value !== '') params.set(name, String(value));
  }
  return useQuery({
    queryKey: [...KEY, 'list', params.toString()],
    queryFn: () => browserApi<AdminMemberList>(`${PATH}?${params}`),
    placeholderData: keepPreviousData,
  });
}

export function useMemberFilters() {
  return useQuery({
    queryKey: [...KEY, 'filters'],
    queryFn: () => browserApi<MemberFilterOptions>(`${PATH}/filters`),
  });
}

export function useMember(id: string) {
  return useQuery({
    queryKey: [...KEY, 'one', id],
    queryFn: () => browserApi<AdminMember>(`${PATH}/${id}`),
  });
}

export type MemberChange =
  | { kind: 'create'; body: object }
  | { kind: 'update'; id: string; body: object }
  | { kind: 'status'; id: string; body: object }
  | { kind: 'remove' | 'restore' | 'remove-photo'; id: string }
  | { kind: 'photo'; id: string; file: File };

function send(change: MemberChange): Promise<AdminMember | null> {
  if (change.kind === 'create') {
    return browserApi(PATH, { method: 'POST', body: change.body });
  }
  const path = `${PATH}/${change.id}`;
  switch (change.kind) {
    case 'update':
      return browserApi(path, { method: 'PATCH', body: change.body });
    case 'status':
      return browserApi(`${path}/status`, {
        method: 'POST',
        body: change.body,
      });
    case 'remove':
      return browserApi(path, { method: 'DELETE' });
    case 'restore':
      return browserApi(`${path}/restore`, { method: 'POST' });
    case 'remove-photo':
      return browserApi(`${path}/photo`, { method: 'DELETE' });
    case 'photo': {
      const body = new FormData();
      body.set('file', change.file);
      return browserApi(`${path}/photo`, { method: 'POST', body });
    }
  }
}

/** Every change to a member record. Afterwards the list and the open record are read again. */
export function useChangeMember() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}
