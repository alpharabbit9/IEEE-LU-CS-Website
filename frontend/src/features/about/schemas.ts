import { z } from 'zod';
import {
  ABOUT_SECTIONS,
  type AboutActivity,
  type AboutContent,
  type AboutInput,
} from './types';

/** The API's limits (ADR 0012 §2); the API stays the authority, these give early help. */
export const MAX_SECTION_TEXT = 5000;
export const MAX_DESCRIPTION = 240;

/** Close enough to the API's count for early feedback: tags out, spaces collapsed. */
export function plainLength(html: string): number {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z]+;/gi, '.')
    .replace(/\s+/g, ' ')
    .trim().length;
}

const section = z
  .string()
  .refine((html) => plainLength(html) <= MAX_SECTION_TEXT, {
    message: `Use at most ${MAX_SECTION_TEXT} characters.`,
  });

export const aboutSchema = z.object({
  intro: section,
  affiliation: section,
  university: section,
  mission: section,
  vision: section,
  objectives: section,
  activities: z.array(
    z.object({
      key: z.string(),
      title: z.string(),
      description: z
        .string()
        .trim()
        .max(MAX_DESCRIPTION, `Use at most ${MAX_DESCRIPTION} characters.`),
    }),
  ),
});

export type AboutValues = z.infer<typeof aboutSchema>;

export function toValues(content: AboutContent): AboutValues {
  return {
    ...(Object.fromEntries(
      ABOUT_SECTIONS.map((name) => [name, content[name] ?? '']),
    ) as Omit<AboutValues, 'activities'>),
    activities: content.activities.map(({ key, title, description }) => ({
      key,
      title,
      description: description ?? '',
    })),
  };
}

const orNull = (html: string) => (html === '' ? null : html);

/** What the page would show for the form as it is now. */
export function toContent(values: AboutValues): AboutContent {
  return {
    ...sections(values),
    activities: values.activities.map(
      ({ key, title, description }): AboutActivity => ({
        key,
        title,
        description: description.trim() || null,
      }),
    ),
  };
}

export function toInput(values: AboutValues): AboutInput {
  return {
    ...sections(values),
    activities: values.activities
      .filter(({ description }) => description.trim() !== '')
      .map(({ key, description }) => ({
        key,
        description: description.trim(),
      })),
  };
}

function sections(values: AboutValues): Omit<AboutContent, 'activities'> {
  return {
    intro: orNull(values.intro),
    affiliation: orNull(values.affiliation),
    university: orNull(values.university),
    mission: orNull(values.mission),
    vision: orNull(values.vision),
    objectives: orNull(values.objectives),
  };
}
