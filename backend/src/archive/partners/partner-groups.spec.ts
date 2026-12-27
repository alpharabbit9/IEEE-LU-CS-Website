import { describe, expect, it } from '@jest/globals';
import {
  chapterToday,
  domainOf,
  fromDateText,
  isPast,
  PARTNER_GROUPS,
  PARTNER_TYPES,
  toDateText,
} from './partner-groups.js';

describe('partner groups (NC-19)', () => {
  it('puts every type in exactly the group whose section guards it', () => {
    for (const type of PARTNER_TYPES) {
      const owners = Object.values(PARTNER_GROUPS).filter(({ types }) =>
        (types as readonly string[]).includes(type),
      );
      expect(owners.map(({ domain }) => domain)).toEqual([domainOf(type)]);
    }
  });

  it('uses the chapter’s date, not the server’s', () => {
    // 20:00 UTC is already the next day in Sylhet.
    const now = new Date('2026-05-31T20:00:00Z');
    expect(toDateText(chapterToday(now))).toBe('2026-06-01');
  });

  it('is past from the end date on', () => {
    const today = fromDateText('2026-06-01');
    expect(isPast(null, today)).toBe(false);
    expect(isPast(fromDateText('2026-06-02'), today)).toBe(false);
    expect(isPast(fromDateText('2026-06-01'), today)).toBe(true);
  });
});
