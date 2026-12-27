import { z } from 'zod';
import { toPeople } from '@/features/members/components/people-field';
import type { Contributor } from '@/features/members/types';
import { chapterToday } from '@/lib/dates';
import { optionalUrl } from '@/lib/optional-url';
import type { ProjectRecord } from './types';

export const MAX_TECH = 8;
export const MAX_TEAM = 20;

const pastDate = z
  .string()
  .refine((date) => date <= chapterToday(), 'This date is in the future.');

/** INN-01. The API checks again. */
export const projectSchema = z
  .object({
    title: z.string().trim().min(3, 'Write a title of at least 3 letters.'),
    summary: z.string().trim().min(10, 'Say in a sentence what it is.'),
    description: z.string().trim(),
    categoryId: z.string().min(1, 'Choose a category.'),
    repoUrl: optionalUrl,
    demoUrl: optionalUrl,
    startedAt: pastDate,
    completedAt: pastDate,
    techStack: z.array(z.string()),
    team: z.custom<Contributor[]>(
      (team) => Array.isArray(team) && team.length > 0,
      'Add at least one person.',
    ),
  })
  .refine(
    ({ startedAt, completedAt }) =>
      !startedAt || !completedAt || completedAt >= startedAt,
    { path: ['completedAt'], message: 'It ends before it starts.' },
  );

export type ProjectValues = z.infer<typeof projectSchema>;

export const toValues = (
  from?: ProjectRecord,
  team: Contributor[] = [],
): ProjectValues => ({
  title: from?.title ?? '',
  summary: from?.summary ?? '',
  description: from?.description ?? '',
  categoryId: from?.category.id ?? '',
  repoUrl: from?.repoUrl ?? '',
  demoUrl: from?.demoUrl ?? '',
  startedAt: from?.startedAt ?? '',
  completedAt: from?.completedAt ?? '',
  techStack: from?.techStack ?? [],
  team: from?.team ?? team,
});

/** An empty optional field is sent as "none". */
export const toBody = ({ techStack, team, ...texts }: ProjectValues) => ({
  ...Object.fromEntries(
    Object.entries(texts).map(([name, value]) => [name, value || null]),
  ),
  techStack,
  team: toPeople(team),
});
