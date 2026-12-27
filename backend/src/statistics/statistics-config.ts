import type { Prisma } from '../generated/prisma/client.js';

export const STATISTICS_KEY = 'homepage.statistics';

/** What can be counted, with the label it has until somebody writes another (HOME-04, NC-12). */
export const STATISTICS = [
  { key: 'MEMBERS', label: 'Active members' },
  { key: 'EVENTS', label: 'Events' },
  { key: 'WORKSHOPS', label: 'Workshops' },
  { key: 'PROJECTS', label: 'Projects' },
  { key: 'PUBLICATIONS', label: 'Publications' },
  { key: 'ACHIEVEMENTS', label: 'Achievements' },
] as const;

export type StatisticKey = (typeof STATISTICS)[number]['key'];
export const STATISTIC_KEYS = STATISTICS.map(({ key }) => key);
export const MAX_LABEL_LENGTH = 40;

export interface StatisticChoice {
  key: StatisticKey;
  label: string;
}

/** The five of HOME-04. */
const DEFAULT = STATISTICS.filter(({ key }) => key !== 'ACHIEVEMENTS');

/** Reads the stored choice; anything that does not fit is left out, nothing stored is the default. */
export function parseStatistics(
  value: Prisma.JsonValue | undefined,
): StatisticChoice[] {
  if (!Array.isArray(value)) return DEFAULT.map((one) => ({ ...one }));
  const seen = new Set<string>();
  return value.flatMap((one) => {
    if (typeof one !== 'object' || one === null || Array.isArray(one))
      return [];
    const known = STATISTICS.find(({ key }) => key === one.key);
    if (!known || seen.has(known.key)) return [];
    seen.add(known.key);
    const label = typeof one.label === 'string' ? one.label.trim() : '';
    return [{ key: known.key, label: label || known.label }];
  });
}
