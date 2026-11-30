import { describe, expect, it } from '@jest/globals';
import {
  checkSettingValue,
  findSettingDefinition,
  PUBLIC_SETTING_KEYS,
  SETTING_DEFINITIONS,
} from './settings-registry.js';

const definition = (key: string) => {
  const found = findSettingDefinition(key);
  if (!found) throw new Error(`missing ${key}`);
  return found;
};

describe('settings registry', () => {
  it('holds exactly the initial schema.md §24 keys, without duplicates', () => {
    const keys = SETTING_DEFINITIONS.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...keys].sort()).toEqual([
      'chapter.address',
      'chapter.email',
      'chapter.facebook',
      'chapter.github',
      'chapter.linkedin',
      'chapter.location',
      'chapter.name',
      'chapter.university',
      'footer.copyright',
    ]);
    expect(PUBLIC_SETTING_KEYS).toContain('chapter.name');
  });

  it('trims text and refuses control characters, overlong values and non-text', () => {
    const name = definition('chapter.name');
    expect(checkSettingValue(name, '  IEEE CS  ')).toEqual({
      ok: true,
      value: 'IEEE CS',
    });
    expect(checkSettingValue(name, 'a\u0000b').ok).toBe(false);
    expect(checkSettingValue(name, 'x'.repeat(201)).ok).toBe(false);
    expect(checkSettingValue(name, 42).ok).toBe(false);
    expect(checkSettingValue(name, { nested: true }).ok).toBe(false);
  });

  it('refuses to clear a required key but clears an optional one', () => {
    expect(checkSettingValue(definition('chapter.name'), null).ok).toBe(false);
    expect(checkSettingValue(definition('chapter.name'), '   ').ok).toBe(false);
    expect(checkSettingValue(definition('chapter.address'), null)).toEqual({
      ok: true,
      value: null,
    });
  });

  it('validates the email and https link kinds', () => {
    const email = definition('chapter.email');
    expect(checkSettingValue(email, 'cs@example.org').ok).toBe(true);
    expect(checkSettingValue(email, 'not-an-email').ok).toBe(false);

    const github = definition('chapter.github');
    expect(checkSettingValue(github, 'https://github.com/ieee').ok).toBe(true);
    expect(checkSettingValue(github, 'http://github.com/ieee').ok).toBe(false);
    expect(checkSettingValue(github, 'javascript:alert(1)').ok).toBe(false);
    expect(checkSettingValue(github, 'github.com/ieee').ok).toBe(false);
  });
});
