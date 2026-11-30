import { describe, expect, it } from '@jest/globals';
import {
  computeChanges,
  formatValue,
  isSensitiveKey,
  readSource,
  readVia,
} from './audit-changes.js';

describe('computeChanges', () => {
  it('lists a role assignment without the auth user id', () => {
    expect(
      computeChanges(null, { userId: 'a1b2', role: 'SUPER_ADMIN' }),
    ).toEqual([
      { field: 'role', before: null, after: 'SUPER_ADMIN', redacted: false },
    ]);
  });

  it('shows only the fields whose value changed', () => {
    expect(
      computeChanges(
        { scopes: ['GALLERY'], name: 'Same' },
        { scopes: ['GALLERY', 'EVENTS'], name: 'Same' },
      ),
    ).toEqual([
      {
        field: 'scopes',
        before: 'GALLERY',
        after: 'GALLERY, EVENTS',
        redacted: false,
      },
    ]);
  });

  it('redacts private fields on both sides (AGENTS.md §10)', () => {
    const changes = computeChanges(
      { email: 'old@example.org', student_id: '111', phone: '01700' },
      {
        email: 'new@example.org',
        student_id: '222',
        phone: '01800',
        passwordHash: 'x',
        accessToken: 'y',
      },
    );
    expect(changes.map(({ field }) => field)).toEqual([
      'email',
      'student_id',
      'phone',
      'passwordHash',
      'accessToken',
    ]);
    for (const change of changes) {
      expect(change).toMatchObject({
        before: null,
        after: null,
        redacted: true,
      });
    }
    expect(JSON.stringify(changes)).not.toMatch(
      /example\.org|0[178]00|111|222/,
    );
  });

  it('redacts private keys that end in Id instead of dropping them', () => {
    expect(computeChanges(null, { ieeeId: '12345' })).toEqual([
      { field: 'ieeeId', before: null, after: null, redacted: true },
    ]);
  });

  it('marks a moved link as changed without showing either id', () => {
    expect(computeChanges({ userId: 'old-id' }, { userId: 'new-id' })).toEqual([
      { field: 'userId', before: null, after: null, redacted: true },
    ]);
  });

  it('leaves out the meta keys source and via', () => {
    expect(
      computeChanges(null, {
        slug: 'ada',
        source: 'roster-import',
        via: 'admin-invite',
      }),
    ).toEqual([{ field: 'slug', before: null, after: 'ada', redacted: false }]);
  });

  it('copes with missing or non-object payloads', () => {
    expect(computeChanges(null, null)).toEqual([]);
    expect(computeChanges('text', [1, 2])).toEqual([]);
  });
});

describe('formatValue', () => {
  it('writes values as plain text', () => {
    expect(formatValue(true)).toBe('Yes');
    expect(formatValue(false)).toBe('No');
    expect(formatValue(3)).toBe('3');
    expect(formatValue([])).toBeNull();
    expect(formatValue('x'.repeat(600))).toHaveLength(500);
  });

  it('hides private and id keys inside nested objects', () => {
    expect(formatValue({ title: 'Lead', email: 'a@b.c', memberId: 'm1' })).toBe(
      'title: Lead; email: hidden',
    );
  });
});

describe('payload helpers', () => {
  it('reads via and source', () => {
    expect(readVia({ via: 'admin-invite' })).toBe('admin-invite');
    expect(readSource({ source: 'roster-import' })).toBe('roster-import');
    expect(readVia({})).toBeNull();
    expect(readSource(null)).toBeNull();
  });

  it.each([
    'email',
    'Email',
    'student_id',
    'ieeeId',
    'refresh_token',
    'apiKey',
  ])('treats %s as sensitive', (key) => expect(isSensitiveKey(key)).toBe(true));

  it.each(['role', 'scopes', 'fullName', 'slug'])(
    'treats %s as displayable',
    (key) => expect(isSensitiveKey(key)).toBe(false),
  );
});
