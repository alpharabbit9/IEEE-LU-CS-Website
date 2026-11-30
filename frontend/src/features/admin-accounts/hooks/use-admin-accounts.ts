'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import type {
  AccountListParams,
  AdminAccount,
  AdminAccountList,
  ContentDomain,
} from '../types';

export const PAGE_SIZE = 20;

const ACCOUNTS_KEY = ['admin', 'accounts'] as const;

export function accountsPath(params: AccountListParams): string {
  const query = new URLSearchParams({
    role: params.role,
    sort: params.sort,
    page: String(params.page),
    pageSize: String(PAGE_SIZE),
  });
  const search = params.search.trim();
  if (search) query.set('search', search);
  return `/admin/accounts?${query.toString()}`;
}

/** One page of accounts. The previous page stays on screen while the next one loads. */
export function useAdminAccounts(params: AccountListParams) {
  return useQuery({
    queryKey: [...ACCOUNTS_KEY, params],
    queryFn: () => browserApi<AdminAccountList>(accountsPath(params)),
    placeholderData: keepPreviousData,
  });
}

export function useContentDomains() {
  return useQuery({
    queryKey: ['admin', 'content-domains'],
    queryFn: () => browserApi<ContentDomain[]>('/admin/content-domains'),
    staleTime: Infinity,
  });
}

/** Every write answers with the account as it now is; the list is refetched after it. */
function useAccountMutation<Variables>(
  request: (variables: Variables) => Promise<AdminAccount>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: () => client.invalidateQueries({ queryKey: ACCOUNTS_KEY }),
  });
}

export function useInviteAdmin() {
  return useAccountMutation(
    (body: {
      fullName: string;
      email: string;
      roleCode: string;
      scopes?: string[];
    }) => browserApi<AdminAccount>('/admin/accounts', { method: 'POST', body }),
  );
}

export function useAssignRole(memberId: string) {
  return useAccountMutation((body: { roleCode: string; scopes?: string[] }) =>
    browserApi<AdminAccount>(`/admin/accounts/${memberId}/roles`, {
      method: 'POST',
      body,
    }),
  );
}

export function useRemoveRole(memberId: string) {
  return useAccountMutation((roleCode: string) =>
    browserApi<AdminAccount>(
      `/admin/accounts/${memberId}/roles/${encodeURIComponent(roleCode)}`,
      { method: 'DELETE' },
    ),
  );
}

export function useReplaceScopes(memberId: string) {
  return useAccountMutation((scopes: string[]) =>
    browserApi<AdminAccount>(`/admin/accounts/${memberId}/scopes`, {
      method: 'PUT',
      body: { scopes },
    }),
  );
}
