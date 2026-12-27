export const ABOUT_SECTIONS = [
  'intro',
  'affiliation',
  'university',
  'mission',
  'vision',
  'objectives',
] as const;

export type AboutSection = (typeof ABOUT_SECTIONS)[number];

export interface AboutActivity {
  key: string;
  title: string;
  description: string | null;
}

/** `GET /about`: sanitised HTML per section, null when empty. */
export type AboutContent = Record<AboutSection, string | null> & {
  activities: AboutActivity[];
};

export type AdminAboutContent = AboutContent & { updatedAt: string | null };

/** `PUT /admin/settings/about` */
export type AboutInput = Record<AboutSection, string | null> & {
  activities: { key: string; description: string }[];
};
