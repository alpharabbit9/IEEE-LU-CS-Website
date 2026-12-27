'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import type {
  ContactMessage,
  ContactMessageList,
  ContactStatus,
} from '../types';

const PATH = '/admin/contact-messages';
const MESSAGES_KEY = ['admin', 'contact-messages'] as const;
export const MESSAGES_PAGE_SIZE = 20;

export function useContactMessages(
  search: string,
  status: ContactStatus | '',
  page: number,
) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(MESSAGES_PAGE_SIZE),
  });
  if (search) query.set('search', search);
  if (status) query.set('status', status);
  return useQuery({
    queryKey: [...MESSAGES_KEY, query.toString()],
    queryFn: () => browserApi<ContactMessageList>(`${PATH}?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function useChangeMessageStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContactStatus }) =>
      browserApi<ContactMessage>(`${PATH}/${id}`, {
        method: 'PATCH',
        body: { status },
      }),
    onSettled: () => client.invalidateQueries({ queryKey: MESSAGES_KEY }),
  });
}
