'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { browserApi, PROXY_PREFIX } from '@/lib/api/browser-client';
import type {
  BulkResult,
  CertifiableAchievement,
  CertifiableEvent,
  CertifiablePeople,
  CertificateDetail,
  CertificateList,
  CertificateType,
  MyCertificate,
} from '../types';

const PATH = '/admin/certificates';
const MINE = '/me/certificates';
const KEY = ['admin', 'certificates'] as const;

export interface CertificateQuery {
  search: string;
  type: CertificateType | '';
  status: 'VALID' | 'REVOKED' | '';
  eventId: string;
  page: number;
  pageSize: number;
}

export const adminPdfHref = (id: string) => `${PROXY_PREFIX}${PATH}/${id}/pdf`;
export const myPdfHref = (id: string) => `${PROXY_PREFIX}${MINE}/${id}/pdf`;

export function useMyCertificates() {
  return useQuery({
    queryKey: ['me', 'certificates'],
    queryFn: () => browserApi<MyCertificate[]>(MINE),
  });
}

export function useCertificates({
  page,
  pageSize,
  ...filters
}: CertificateQuery) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  for (const [name, value] of Object.entries(filters)) {
    if (value) query.set(name, value);
  }
  return useQuery({
    queryKey: [...KEY, 'list', query.toString()],
    queryFn: () => browserApi<CertificateList>(`${PATH}?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function useCertificate(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'detail', id],
    queryFn: () => browserApi<CertificateDetail>(`${PATH}/${id}`),
    enabled: id !== null,
  });
}

/** Events with members on record, latest first. */
export function useCertifiableEvents(search = '') {
  return useQuery({
    queryKey: [...KEY, 'events', search],
    queryFn: () =>
      browserApi<CertifiableEvent[]>(
        `${PATH}/events?${new URLSearchParams({ search })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useCertifiablePeople(eventId: string) {
  return useQuery({
    queryKey: [...KEY, 'people', eventId],
    queryFn: () =>
      browserApi<CertifiablePeople>(`${PATH}/events/${eventId}/people`),
    enabled: eventId !== '',
  });
}

export function useCertifiableAchievements(search: string) {
  return useQuery({
    queryKey: [...KEY, 'achievements', search],
    queryFn: () =>
      browserApi<CertifiableAchievement[]>(
        `${PATH}/achievements?${new URLSearchParams({ search })}`,
      ),
    enabled: search !== '',
    placeholderData: keepPreviousData,
  });
}

function useCertificateChange<Input, Output>(
  run: (input: Input) => Promise<Output>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    // After a refusal too: someone else may have been faster.
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

export function useIssueCertificate() {
  return useCertificateChange((body: object) =>
    browserApi<CertificateDetail>(PATH, { method: 'POST', body }),
  );
}

export function useBulkIssue() {
  return useCertificateChange((body: object) =>
    browserApi<BulkResult>(`${PATH}/bulk`, { method: 'POST', body }),
  );
}

export function useRevokeCertificate(id: string) {
  return useCertificateChange((reason: string) =>
    browserApi<CertificateDetail>(`${PATH}/${id}/revoke`, {
      method: 'POST',
      body: { reason },
    }),
  );
}
