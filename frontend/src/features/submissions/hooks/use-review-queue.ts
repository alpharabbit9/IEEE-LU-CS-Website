'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { AchievementRecord } from '@/features/achievements/types';
import { browserApi } from '@/lib/api/browser-client';
import type {
  ContentType,
  ReviewStep,
  SubmissionDetail,
  SubmissionList,
  SubmissionStatus,
} from '../types';

const PATH = '/admin/submissions';
const ACHIEVEMENTS = '/admin/achievements';
export const ACHIEVEMENT_MEMBERS = `${ACHIEVEMENTS}/member-options`;
const QUEUE = ['admin', 'submissions'] as const;

export interface QueueQuery {
  search: string;
  type: ContentType | '';
  /** Empty: everything that waits for a reviewer. */
  status: SubmissionStatus | '';
  page: number;
  pageSize: number;
}

export function useReviewQueue({ page, pageSize, ...filters }: QueueQuery) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  for (const [name, value] of Object.entries(filters)) {
    if (value) query.set(name, value);
  }
  return useQuery({
    queryKey: [...QUEUE, 'list', query.toString()],
    queryFn: () => browserApi<SubmissionList>(`${PATH}?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function useSubmission(id: string | null) {
  return useQuery({
    queryKey: [...QUEUE, 'detail', id],
    queryFn: () => browserApi<SubmissionDetail>(`${PATH}/${id}`),
    enabled: id !== null,
  });
}

export function useReviewedAchievement(id: string) {
  return useQuery({
    queryKey: [...QUEUE, 'achievement', id],
    queryFn: () => browserApi<AchievementRecord>(`${ACHIEVEMENTS}/${id}`),
  });
}

/** The address works for five minutes, so it is renewed before it runs out. */
export function useProofLink(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...QUEUE, 'proof', id],
    queryFn: () => browserApi<{ url: string }>(`${ACHIEVEMENTS}/${id}/proof`),
    enabled,
    staleTime: 0,
    gcTime: 0,
    refetchInterval: 4 * 60_000,
  });
}

function useQueueChange<Input>(run: (input: Input) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    // After a refusal too: someone else may have moved it on.
    onSettled: () => client.invalidateQueries({ queryKey: QUEUE }),
  });
}

export function useReview(id: string) {
  return useQueueChange(({ step, ...body }: ReviewStep) =>
    browserApi<SubmissionDetail>(`${PATH}/${id}/${step}`, {
      method: 'POST',
      body,
    }),
  );
}

export function useEditAchievement(id: string) {
  return useQueueChange((body: object) =>
    browserApi<AchievementRecord>(`${ACHIEVEMENTS}/${id}`, {
      method: 'PUT',
      body,
    }),
  );
}

export function useRecordAchievement() {
  return useQueueChange((body: object) =>
    browserApi<AchievementRecord>(ACHIEVEMENTS, { method: 'POST', body }),
  );
}
