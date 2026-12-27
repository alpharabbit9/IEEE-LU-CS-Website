import { z } from 'zod';
import type { AdminEntry, AdminLink, LinkKind } from './types';

/** The API's rules (ADR 0036), for early help; the API stays the authority. */
export const entrySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Enter a title.')
    .max(160, 'Use at most 160 characters.'),
  entryDate: z
    .string()
    .regex(/^(19[5-9]\d|20\d\d)-\d{2}-\d{2}$/, 'Choose a date from 1950 on.'),
  description: z.string().trim().max(2000, 'Use at most 2,000 characters.'),
});
export type EntryValues = z.infer<typeof entrySchema>;

export const toEntryValues = (entry?: AdminEntry): EntryValues => ({
  title: entry?.title ?? '',
  entryDate: entry?.entryDate ?? '',
  description: entry?.description ?? '',
});

/** One record of each kind, as the table has it. */
export type ChosenLinks = Partial<Record<LinkKind, Omit<AdminLink, 'kind'>>>;

export const toChosenLinks = (entry?: AdminEntry): ChosenLinks =>
  Object.fromEntries(
    (entry?.links ?? []).map(({ kind, ...link }) => [kind, link]),
  );

export const toEntryInput = (values: EntryValues, links: ChosenLinks) => ({
  title: values.title,
  entryDate: values.entryDate,
  description: values.description || null,
  eventId: links.EVENT?.id ?? null,
  sessionId: links.SESSION?.id ?? null,
  projectId: links.PROJECT?.id ?? null,
  achievementId: links.ACHIEVEMENT?.id ?? null,
  publicationId: links.PUBLICATION?.id ?? null,
});
export type EntryInput = ReturnType<typeof toEntryInput>;
