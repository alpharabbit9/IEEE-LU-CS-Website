import { apiRequest } from '@/lib/api/server-client';
import type { AchievementFilters, AchievementList } from './types';

export interface AchievementQuery {
  year: string;
  category: string;
  member: string;
  cursor: string;
}

/** Reads the filters out of the address; anything odd counts as "not set". */
export function readAchievementQuery(
  params: Record<string, string | string[] | undefined>,
): AchievementQuery {
  const one = (name: string, max: number) => {
    const value = params[name];
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
  };
  const year = one('year', 4);
  return {
    year: /^(19[5-9]\d|20\d\d)$/.test(year) ? year : '',
    category: one('category', 100),
    member: one('member', 200),
    cursor: one('cursor', 400),
  };
}

export function achievementsHref(query: Partial<AchievementQuery>): string {
  const params = new URLSearchParams(
    Object.entries(query).filter(([, value]) => value),
  ).toString();
  return params ? `/achievements?${params}` : '/achievements';
}

/** Null when the API cannot be reached. Never cached: hiding one must work at once (PRIV-05). */
export async function getAchievements(
  query: Partial<AchievementQuery>,
  limit = 12,
): Promise<AchievementList | null> {
  const params = new URLSearchParams(
    achievementsHref(query).split('?')[1] ?? '',
  );
  params.set('limit', String(limit));
  try {
    return await apiRequest<AchievementList>(`/achievements?${params}`);
  } catch {
    return null;
  }
}

export async function getAchievementFilters(): Promise<AchievementFilters | null> {
  try {
    return await apiRequest<AchievementFilters>('/achievements/filters');
  } catch {
    return null;
  }
}
