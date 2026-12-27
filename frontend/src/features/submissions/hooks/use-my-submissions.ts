'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AchievementCategory,
  MyAchievement,
} from '@/features/achievements/types';
import { browserApi } from '@/lib/api/browser-client';
import type { MySubmission } from '../types';

const LIST = '/me/submissions';
const ACHIEVEMENTS = '/me/achievements';
const MINE = ['me', 'submissions'] as const;

export function useMySubmissions() {
  return useQuery({
    queryKey: [...MINE, 'list'],
    queryFn: () => browserApi<MySubmission[]>(LIST),
  });
}

export function useMyAchievement(id: string, enabled = true) {
  return useQuery({
    queryKey: [...MINE, 'achievement', id],
    queryFn: () => browserApi<MyAchievement>(`${ACHIEVEMENTS}/${id}`),
    enabled,
  });
}

export function useAchievementCategories() {
  return useQuery({
    queryKey: ['achievement-categories'],
    queryFn: () =>
      browserApi<AchievementCategory[]>('/achievements/categories'),
    staleTime: 5 * 60_000,
  });
}

/** Whatever changes here may also change the bell and the public profile. */
function useMyChange<Input, Output>(run: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: MINE }),
        client.invalidateQueries({ queryKey: ['notifications'] }),
      ]),
  });
}

export interface AchievementChange {
  /** Absent for a new one. */
  id?: string;
  body: object;
  /** A new file, `null` to take the present one away, `undefined` to leave it. */
  proof?: File | null;
}

export function useSaveAchievement() {
  return useMyChange(async ({ id, body, proof }: AchievementChange) => {
    let saved = await browserApi<MyAchievement>(
      id ? `${ACHIEVEMENTS}/${id}` : ACHIEVEMENTS,
      { method: id ? 'PUT' : 'POST', body },
    );
    if (proof !== undefined) {
      let form: FormData | undefined;
      if (proof) {
        form = new FormData();
        form.set('file', proof);
      }
      try {
        saved = await browserApi<MyAchievement>(
          `${ACHIEVEMENTS}/${saved.id}/proof`,
          { method: form ? 'POST' : 'DELETE', body: form },
        );
      } catch (error) {
        throw new ProofNotSavedError(saved.id, error);
      }
    }
    return saved;
  });
}

/** The text is safe, only the file is not: trying again must not create a second achievement. */
export class ProofNotSavedError extends Error {
  constructor(
    readonly achievementId: string,
    cause: unknown,
  ) {
    super('The proof file was not saved', { cause });
  }
}

export function useSubmitSubmission() {
  return useMyChange((id: string) =>
    browserApi<void>(`${LIST}/${id}/submit`, { method: 'POST' }),
  );
}

export function useAchievementVisibility(id: string) {
  return useMyChange((isPublic: boolean) =>
    browserApi<MyAchievement>(`${ACHIEVEMENTS}/${id}/visibility`, {
      method: 'PATCH',
      body: { isPublic },
    }),
  );
}
