import { describe, expect, it } from '@jest/globals';
import { slugCandidate, slugifyName } from './slug.js';

describe('slugifyName (IA-01)', () => {
  it.each([
    ['Ada Lovelace', 'ada-lovelace'],
    ['  Ada   Lovelace  ', 'ada-lovelace'],
    ['José Ñúñez', 'jose-nunez'],
    ["Mary-Jane O'Connor", 'mary-jane-o-connor'],
    ['A.B. Smith Jr.', 'a-b-smith-jr'],
    ['Room 101', 'room-101'],
  ])('%s → %s', (name, slug) => {
    expect(slugifyName(name)).toBe(slug);
  });

  it('falls back to a fixed base when nothing survives normalisation', () => {
    expect(slugifyName('মোহাম্মদ')).toBe('member');
    expect(slugifyName('!!!')).toBe('member');
  });

  it('caps the base at 80 characters without leaving a trailing hyphen', () => {
    const slug = slugifyName(`${'a'.repeat(79)} bcd`);

    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('slugCandidate', () => {
  it('uses the bare base first, then numeric suffixes from 2', () => {
    expect([1, 2, 3].map((attempt) => slugCandidate('ada', attempt))).toEqual([
      'ada',
      'ada-2',
      'ada-3',
    ]);
  });
});
