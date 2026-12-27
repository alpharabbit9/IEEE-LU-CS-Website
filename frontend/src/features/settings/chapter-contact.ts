const SOCIAL = [
  { key: 'chapter.facebook', label: 'Facebook' },
  { key: 'chapter.linkedin', label: 'LinkedIn' },
  { key: 'chapter.github', label: 'GitHub' },
] as const;

export interface ChapterContact {
  email: string | null;
  university: string | null;
  /** Address and city on one line; empty when neither is set. */
  place: string;
  social: { url: string; label: string }[];
}

/** How to reach the chapter, from the public settings: the footer and `/contact` (CON-01). */
export function chapterContact(
  settings: Record<string, string | null>,
): ChapterContact {
  return {
    email: settings['chapter.email'] ?? null,
    university: settings['chapter.university'] ?? null,
    place: [settings['chapter.address'], settings['chapter.location']]
      .filter(Boolean)
      .join(', '),
    social: SOCIAL.flatMap(({ key, label }) => {
      const url = settings[key];
      return url ? [{ url, label }] : [];
    }),
  };
}
