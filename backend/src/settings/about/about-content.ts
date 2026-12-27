import {
  richTextToPlain,
  sanitizeRichText,
} from '../../common/rich-text/rich-text.js';

/** The `site_settings` key (RD-20). It has its own endpoints, so it is not in the text registry. */
export const ABOUT_CONTENT_KEY = 'about.content';

/** Rich-text sections of the About page (ABT-01, ABT-02), in page order. */
export const ABOUT_SECTIONS = [
  'intro',
  'affiliation',
  'university',
  'mission',
  'vision',
  'objectives',
] as const;

export type AboutSection = (typeof ABOUT_SECTIONS)[number];

/** The nine "What We Do" cards, exactly as ABT-03 names them. Only their descriptions are edited. */
export const ABOUT_ACTIVITIES = [
  { key: 'technical-workshops', title: 'Technical Workshops' },
  { key: 'seminars', title: 'Seminars' },
  { key: 'competitions', title: 'Competitions' },
  { key: 'hackathons', title: 'Hackathons' },
  { key: 'research', title: 'Research' },
  { key: 'publications', title: 'Publications' },
  { key: 'community-activities', title: 'Community Activities' },
  { key: 'networking', title: 'Networking' },
  { key: 'professional-development', title: 'Professional Development' },
] as const;

export const ACTIVITY_KEYS: readonly string[] = ABOUT_ACTIVITIES.map(
  ({ key }) => key,
);

export const MAX_SECTION_TEXT = 5_000;
/** Markup allowance on top of the text limit; stops oversized payloads before parsing. */
export const MAX_SECTION_HTML = 20_000;
export const MAX_ACTIVITY_DESCRIPTION = 240;

export type AboutContent = Record<AboutSection, string | null> & {
  /** Description per activity key; a missing key has none. */
  activities: Record<string, string>;
};

/** Sanitised HTML, or null when nothing readable is left. */
export function cleanSection(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const html = sanitizeRichText(value);
  return richTextToPlain(html) === '' ? null : html;
}

/** Reads the stored JSON defensively: unknown keys are dropped and every section is re-sanitised. */
export function parseAboutContent(value: unknown): AboutContent {
  const source =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : {};
  const stored =
    typeof source.activities === 'object' && source.activities !== null
      ? (source.activities as Record<string, unknown>)
      : {};

  const activities: Record<string, string> = {};
  for (const key of ACTIVITY_KEYS) {
    const description = stored[key];
    if (typeof description === 'string' && description.trim() !== '') {
      activities[key] = description.trim();
    }
  }
  return {
    intro: cleanSection(source.intro),
    affiliation: cleanSection(source.affiliation),
    university: cleanSection(source.university),
    mission: cleanSection(source.mission),
    vision: cleanSection(source.vision),
    objectives: cleanSection(source.objectives),
    activities,
  };
}

/**
 * The changed parts as readable text, for the audit log: the viewer is for committee members, who
 * must not have to read markup (ADM-01).
 */
export function aboutChanges(
  before: AboutContent,
  after: AboutContent,
): {
  before: Record<string, string | null>;
  after: Record<string, string | null>;
} {
  const change = {
    before: {} as Record<string, string | null>,
    after: {} as Record<string, string | null>,
  };
  const plain = (html: string | null) =>
    html === null ? null : richTextToPlain(html);

  for (const section of ABOUT_SECTIONS) {
    if (before[section] === after[section]) continue;
    change.before[section] = plain(before[section]);
    change.after[section] = plain(after[section]);
  }
  for (const { key, title } of ABOUT_ACTIVITIES) {
    const from = before.activities[key] ?? null;
    const to = after.activities[key] ?? null;
    if (from === to) continue;
    change.before[title] = from;
    change.after[title] = to;
  }
  return change;
}
