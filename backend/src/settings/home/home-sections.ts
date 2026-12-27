import type { Prisma } from '../../generated/prisma/client.js';

export const HOME_SECTIONS_KEY = 'homepage.sections';

/**
 * The sections of Home that can be switched off (ADM-07), in the order of design.md §13. The hero
 * and the closing call always stay: without them the page has no beginning and no way to join.
 */
export const HOME_SECTIONS = [
  { key: 'CATEGORIES', label: 'Moving line of event categories' },
  { key: 'STATISTICS', label: 'Impact numbers' },
  { key: 'ABOUT', label: 'About preview' },
  { key: 'PILLARS', label: 'Three good reasons to join' },
  { key: 'EVENTS', label: 'Events' },
  { key: 'PROJECTS', label: 'Innovations' },
  { key: 'ACHIEVEMENTS', label: 'Achievements' },
  { key: 'POSTS', label: 'Recent posts' },
  { key: 'TEAM', label: 'Our team' },
  { key: 'PARTNERS', label: 'Sponsors and collaborations' },
] as const;

export type HomeSectionKey = (typeof HOME_SECTIONS)[number]['key'];
export const HOME_SECTION_KEYS = HOME_SECTIONS.map(({ key }) => key);

/**
 * Only what is switched off is stored, so a section added later is visible without anybody saving
 * the setting again. Unknown keys are ignored.
 */
export function parseHiddenSections(
  value: Prisma.JsonValue | undefined,
): HomeSectionKey[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return [];
  const { hidden } = value;
  return Array.isArray(hidden)
    ? HOME_SECTION_KEYS.filter((key) => hidden.includes(key))
    : [];
}
