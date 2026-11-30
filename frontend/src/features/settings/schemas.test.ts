import { navItemSchema, settingsSchema } from './schemas';
import type { AdminSetting } from './types';

const setting = (overrides: Partial<AdminSetting>): AdminSetting => ({
  key: 'chapter.address',
  value: null,
  description: '',
  kind: 'text',
  maxLength: 20,
  isPublic: true,
  isRequired: false,
  updatedAt: null,
  ...overrides,
});

describe('settingsSchema', () => {
  const schema = settingsSchema([
    setting({ key: 'chapter.name', isRequired: true }),
    setting({ key: 'chapter.email', kind: 'email', maxLength: 254 }),
    setting({ key: 'chapter.github', kind: 'https-url', maxLength: 2048 }),
  ]);
  const values = (overrides: Record<string, string>) => ({
    chapter__name: 'IEEE CS',
    chapter__email: '',
    chapter__github: '',
    ...overrides,
  });

  it('accepts empty optional fields and valid values', () => {
    expect(schema.safeParse(values({})).success).toBe(true);
    expect(
      schema.safeParse(
        values({
          chapter__email: 'cs@example.org',
          chapter__github: 'https://github.com/x',
        }),
      ).success,
    ).toBe(true);
  });

  it('refuses an empty required field, a long value, a bad email and a non-https link', () => {
    expect(schema.safeParse(values({ chapter__name: '  ' })).success).toBe(
      false,
    );
    expect(
      schema.safeParse(values({ chapter__name: 'x'.repeat(21) })).success,
    ).toBe(false);
    expect(schema.safeParse(values({ chapter__email: 'nope' })).success).toBe(
      false,
    );
    expect(
      schema.safeParse(values({ chapter__github: 'http://github.com/x' }))
        .success,
    ).toBe(false);
  });
});

describe('navItemSchema', () => {
  const base = {
    label: 'Events',
    url: '/events',
    parentId: '',
    isVisible: true,
  };

  it('accepts a same-site path, an https link and a top-level heading without a link', () => {
    expect(navItemSchema.safeParse(base).success).toBe(true);
    expect(
      navItemSchema.safeParse({ ...base, url: 'https://www.ieee.org' }).success,
    ).toBe(true);
    expect(navItemSchema.safeParse({ ...base, url: '' }).success).toBe(true);
  });

  it('refuses unsafe or relative links', () => {
    for (const url of [
      'events',
      '//evil.example',
      'javascript:alert(1)',
      'http://x.org',
    ]) {
      expect(navItemSchema.safeParse({ ...base, url }).success).toBe(false);
    }
  });

  it('requires a link inside a group and a non-empty label', () => {
    const inGroup = navItemSchema.safeParse({
      ...base,
      url: '',
      parentId: 'more',
    });
    expect(inGroup.success).toBe(false);
    expect(inGroup.error?.issues[0].path).toEqual(['url']);
    expect(navItemSchema.safeParse({ ...base, label: ' ' }).success).toBe(
      false,
    );
  });
});
