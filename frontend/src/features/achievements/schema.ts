import { z } from 'zod';
import { chapterToday } from '@/lib/dates';
import { optionalUrl } from '@/lib/optional-url';
import type { AchievementRecord } from './types';

/** ACH-02. The API checks again; this is for a quick answer. */
export const achievementSchema = z.object({
  title: z.string().trim().min(3, 'Write a title of at least 3 letters.'),
  categoryId: z.string().min(1, 'Choose a category.'),
  achievementDate: z
    .string()
    .min(1, 'Choose the date.')
    .refine((date) => date <= chapterToday(), 'This date is in the future.'),
  rank: z.string().trim(),
  issuer: z.string().trim(),
  eventName: z.string().trim(),
  description: z.string().trim(),
  proofUrl: optionalUrl,
  projectId: z.string(),
});

export type AchievementValues = z.infer<typeof achievementSchema>;

export const toValues = (from?: AchievementRecord): AchievementValues => ({
  title: from?.title ?? '',
  categoryId: from?.category.id ?? '',
  achievementDate: from?.achievementDate ?? '',
  rank: from?.rank ?? '',
  issuer: from?.issuer ?? '',
  eventName: from?.eventName ?? '',
  description: from?.description ?? '',
  proofUrl: from?.proofUrl ?? '',
  projectId: from?.project?.id ?? '',
});

/** An empty optional field is sent as "none". */
export const toBody = (values: AchievementValues) =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, value || null]),
  );
