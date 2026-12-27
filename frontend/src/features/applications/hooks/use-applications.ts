'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import type {
  ApplicationDetail,
  ApplicationFilter,
  ApplicationList,
  ReviewStep,
} from '../types';

const PATH = '/admin/applications';
const APPLICATIONS_KEY = ['admin', 'applications'] as const;
const detailKey = (id: string) => [...APPLICATIONS_KEY, 'detail', id] as const;

export interface ApplicationQuery {
  search: string;
  status: ApplicationFilter | '';
  sort: 'newest' | 'oldest';
  page: number;
  pageSize: number;
}

export function useApplications({
  search,
  status,
  sort,
  page,
  pageSize,
}: ApplicationQuery) {
  const query = new URLSearchParams({
    sort,
    page: String(page),
    pageSize: String(pageSize),
  });
  if (search) query.set('search', search);
  if (status) query.set('status', status);
  return useQuery({
    queryKey: [...APPLICATIONS_KEY, 'list', query.toString()],
    queryFn: () => browserApi<ApplicationList>(`${PATH}?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function useApplication(id: string | null) {
  return useQuery({
    queryKey: detailKey(id ?? ''),
    queryFn: () => browserApi<ApplicationDetail>(`${PATH}/${id}`),
    enabled: id !== null,
  });
}

export function useReviewApplication(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ step, ...body }: ReviewStep) =>
      browserApi<ApplicationDetail>(`${PATH}/${id}/${step}`, {
        method: 'POST',
        body,
      }),
    onSuccess: (detail) => client.setQueryData(detailKey(id), detail),
    // After a refusal too: someone else may have moved the application on.
    onSettled: () => client.invalidateQueries({ queryKey: APPLICATIONS_KEY }),
  });
}
