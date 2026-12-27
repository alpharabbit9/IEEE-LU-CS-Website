import { z } from 'zod';
import { fromChapterInput, toChapterInput } from '@/lib/dates';
import type { AdminEvent, AdminSpeaker } from './types';

const text = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters.`);
const webAddress = text(300).refine(
  (value) => value === '' || isWebAddress(value),
  'Enter a full address, like https://example.org.',
);

/** The API's rules (ADR 0021), for early help; the API stays the authority. */
export const eventSchema = z
  .object({
    title: text(160).min(3, 'Enter the title.'),
    categoryId: z.string().min(1, 'Choose a category.'),
    startAt: z.string().min(1, 'Enter when it starts.'),
    endAt: z.string().min(1, 'Enter when it ends.'),
    summary: text(300),
    description: z.string(),
    isOnline: z.boolean(),
    venue: text(200),
    onlineUrl: webAddress,
    partnerIds: z.array(z.string()),
  })
  .refine(({ startAt, endAt }) => !startAt || !endAt || endAt >= startAt, {
    path: ['endAt'],
    message: 'The end must not be before the start.',
  });
export type EventValues = z.infer<typeof eventSchema>;

export function toEventValues(event?: AdminEvent): EventValues {
  return {
    title: event?.title ?? '',
    categoryId: event?.categoryId ?? '',
    startAt: event ? toChapterInput(event.startAt) : '',
    endAt: event ? toChapterInput(event.endAt) : '',
    summary: event?.summary ?? '',
    description: event?.description ?? '',
    isOnline: event?.isOnline ?? false,
    venue: event?.venue ?? '',
    onlineUrl: event?.onlineUrl ?? '',
    partnerIds: event?.partnerIds ?? [],
  };
}

export function toEventInput(values: EventValues): object {
  return {
    ...values,
    startAt: fromChapterInput(values.startAt),
    endAt: fromChapterInput(values.endAt),
    summary: values.summary || null,
    description: values.description || null,
    venue: values.venue || null,
    onlineUrl: (values.isOnline && values.onlineUrl) || null,
  };
}

export const speakerSchema = z.object({
  name: text(120),
  designation: text(160),
  profileUrl: webAddress,
});
export type SpeakerValues = z.infer<typeof speakerSchema>;

export function toSpeakerValues(speaker?: AdminSpeaker): SpeakerValues {
  return {
    name: speaker?.name ?? '',
    designation: speaker?.designation ?? '',
    profileUrl: speaker?.profileUrl ?? '',
  };
}

export const categorySchema = z.object({
  name: text(60).min(2, 'Enter the name.'),
  description: text(300),
});
export type CategoryValues = z.infer<typeof categorySchema>;

function isWebAddress(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    return new URL(value).hostname.includes('.');
  } catch {
    return false;
  }
}
