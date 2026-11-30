import { isEmail, isURL } from 'class-validator';

/** How a setting's value is checked; also tells the dashboard (Phase 09) which input to render. */
export type SettingKind = 'text' | 'email' | 'https-url';

export interface SettingDefinition {
  readonly key: string;
  readonly description: string;
  readonly kind: SettingKind;
  readonly maxLength: number;
  /** Returned by `GET /settings/public`. A key that is not public never leaves the admin API. */
  readonly isPublic: boolean;
  /** A required setting cannot be cleared. */
  readonly isRequired: boolean;
}

/**
 * The only keys that may be written to `site_settings` (plan.md Phase 08). The public endpoint reads
 * this list, not the table, so a stray row can never leak. A phase that needs a new key adds it
 * here. Secrets never belong in settings (schema.md §24).
 */
export const SETTING_DEFINITIONS: readonly SettingDefinition[] = [
  {
    key: 'chapter.name',
    description: 'Chapter name shown in the header, footer and page titles.',
    kind: 'text',
    maxLength: 200,
    isPublic: true,
    isRequired: true,
  },
  {
    key: 'chapter.email',
    description: 'Public contact email address of the chapter.',
    kind: 'email',
    maxLength: 254,
    isPublic: true,
    isRequired: false,
  },
  {
    key: 'chapter.address',
    description: 'Postal address shown in the footer contact column.',
    kind: 'text',
    maxLength: 500,
    isPublic: true,
    isRequired: false,
  },
  {
    key: 'chapter.university',
    description: 'Host university name.',
    kind: 'text',
    maxLength: 200,
    isPublic: true,
    isRequired: false,
  },
  {
    key: 'chapter.location',
    description: 'City and country of the chapter.',
    kind: 'text',
    maxLength: 200,
    isPublic: true,
    isRequired: false,
  },
  {
    key: 'chapter.facebook',
    description: 'Facebook page link (https).',
    kind: 'https-url',
    maxLength: 2048,
    isPublic: true,
    isRequired: false,
  },
  {
    key: 'chapter.linkedin',
    description: 'LinkedIn page link (https).',
    kind: 'https-url',
    maxLength: 2048,
    isPublic: true,
    isRequired: false,
  },
  {
    key: 'chapter.github',
    description: 'GitHub organisation link (https).',
    kind: 'https-url',
    maxLength: 2048,
    isPublic: true,
    isRequired: false,
  },
  {
    key: 'footer.copyright',
    description: 'Copyright line in the footer base row.',
    kind: 'text',
    maxLength: 300,
    isPublic: true,
    isRequired: false,
  },
];

const BY_KEY = new Map(SETTING_DEFINITIONS.map((d) => [d.key, d]));

export function findSettingDefinition(
  key: string,
): SettingDefinition | undefined {
  return BY_KEY.get(key);
}

export const PUBLIC_SETTING_KEYS: readonly string[] =
  SETTING_DEFINITIONS.filter((d) => d.isPublic).map((d) => d.key);

export type SettingCheck =
  | { readonly ok: true; readonly value: string | null }
  | { readonly ok: false; readonly message: string };

// Matching control characters is the point of this pattern.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

/**
 * Validates and normalises one submitted value. `null` (or an all-blank string) clears the setting.
 * Values are trimmed; control characters are refused so nothing odd reaches the page markup.
 */
export function checkSettingValue(
  definition: SettingDefinition,
  raw: unknown,
): SettingCheck {
  if (raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return definition.isRequired
      ? { ok: false, message: 'This setting cannot be empty.' }
      : { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false, message: 'The value must be text.' };
  }

  const value = raw.trim();
  if (value.length > definition.maxLength) {
    return {
      ok: false,
      message: `The value must be at most ${definition.maxLength} characters.`,
    };
  }
  if (CONTROL_CHARACTERS.test(value)) {
    return { ok: false, message: 'The value contains invalid characters.' };
  }

  switch (definition.kind) {
    case 'email':
      return isEmail(value)
        ? { ok: true, value }
        : { ok: false, message: 'Enter a valid email address.' };
    case 'https-url':
      return isURL(value, {
        protocols: ['https'],
        require_protocol: true,
        require_valid_protocol: true,
      })
        ? { ok: true, value }
        : { ok: false, message: 'Enter a full link starting with https://.' };
    case 'text':
      return { ok: true, value };
  }
}
