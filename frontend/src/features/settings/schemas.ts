import { z } from 'zod';
import { fieldName } from './setting-fields';
import type { AdminSetting } from './types';

// The same rules as the API (ADR 0010 §4–5); the API stays the authority, these give early help.
const HTTPS_URL = /^https:\/\/[^\s/?#@]+\.[^\s/?#@]+(?:[/?#]\S*)?$/i;
const SAME_SITE_PATH = /^\/(?![/\\])[^\s\\]*$/;

function settingRule(setting: AdminSetting) {
  const text = z
    .string()
    .trim()
    .max(setting.maxLength, `Use at most ${setting.maxLength} characters.`);
  const required = setting.isRequired
    ? text.min(1, 'This cannot be empty.')
    : text;
  switch (setting.kind) {
    case 'email':
      return required.refine(
        (value) => value === '' || z.email().safeParse(value).success,
        'Enter a valid email address, like chapter@example.org.',
      );
    case 'https-url':
      return required.refine(
        (value) => value === '' || HTTPS_URL.test(value),
        'Enter the full link, starting with https://.',
      );
    case 'text':
      return required;
  }
}

/** Built from the settings the API returned, so a new key needs no frontend change. */
export function settingsSchema(items: AdminSetting[]) {
  return z.object(
    Object.fromEntries(
      items.map((item) => [fieldName(item.key), settingRule(item)]),
    ),
  );
}

export type SettingsValues = Record<string, string>;

export const navItemSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, 'Enter the text people will see.')
      .max(80, 'Use at most 80 characters.'),
    url: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === '' || SAME_SITE_PATH.test(value) || HTTPS_URL.test(value),
        'Use a page of this site starting with / (for example /events) or a full https:// link.',
      ),
    /** '' = top level. */
    parentId: z.string(),
    isVisible: z.boolean(),
  })
  .refine((values) => values.parentId === '' || values.url !== '', {
    path: ['url'],
    message: 'A link inside a group needs an address.',
  });

export type NavItemValues = z.infer<typeof navItemSchema>;
