/**
 * What a member shows publicly (PRIV-04). Stored in `members.privacy_settings`; a missing key means
 * the default, so roster members without an account are covered too. Email and phone are private
 * until the member says otherwise (PRIV-02).
 */
export const PRIVACY_DEFAULTS = {
  email: false,
  phone: false,
  batch: true,
  bio: true,
  links: true,
} as const;

export type PrivacyField = keyof typeof PRIVACY_DEFAULTS;
export type PrivacySettings = Record<PrivacyField, boolean>;

export const PRIVACY_FIELDS = Object.keys(PRIVACY_DEFAULTS) as PrivacyField[];

/** Anything that is not a plain boolean falls back to the default. */
export function readPrivacy(stored: unknown): PrivacySettings {
  const values =
    typeof stored === 'object' && stored !== null
      ? (stored as Record<string, unknown>)
      : {};
  return Object.fromEntries(
    PRIVACY_FIELDS.map((field) => {
      const value = values[field];
      return [
        field,
        typeof value === 'boolean' ? value : PRIVACY_DEFAULTS[field],
      ];
    }),
  ) as PrivacySettings;
}

const HIDDEN_ACHIEVEMENTS = 'hiddenAchievements';

/** Achievements the member keeps off the site (PRIV-04, RD-21); everything else is shown. */
export function readHiddenAchievements(stored: unknown): string[] {
  const list =
    typeof stored === 'object' && stored !== null
      ? (stored as Record<string, unknown>)[HIDDEN_ACHIEVEMENTS]
      : undefined;
  return Array.isArray(list)
    ? list.filter((id): id is string => typeof id === 'string')
    : [];
}

/** The whole settings value to store after some of it changed; what is not named stays. */
export function mergePrivacy(
  stored: unknown,
  changes: Partial<PrivacySettings> & { hiddenAchievements?: string[] },
) {
  const { hiddenAchievements = readHiddenAchievements(stored), ...switches } =
    changes;
  return {
    ...readPrivacy(stored),
    ...switches,
    [HIDDEN_ACHIEVEMENTS]: hiddenAchievements,
  };
}

/** Profiles stay public after graduation; INACTIVE ones do not (MEM-03, ALU-02). */
export const PUBLIC_PROFILE_STATUSES = ['ACTIVE', 'ALUMNI'] as const;
