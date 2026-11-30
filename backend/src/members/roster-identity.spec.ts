import { describe, expect, it } from '@jest/globals';
import {
  namesMatch,
  normalizeIeeeId,
  normalizePersonName,
} from './roster-identity.js';

describe('roster identity', () => {
  it('compares IEEE IDs trimmed and case-insensitively', () => {
    expect(normalizeIeeeId('  LM62220 ')).toBe('lm62220');
    expect(normalizeIeeeId('101994119')).toBe('101994119');
  });

  it('ignores case, dots and extra whitespace in names', () => {
    expect(normalizePersonName('  S. M.  Musa\tTaluckdar ')).toBe(
      's m musa taluckdar',
    );
    expect(namesMatch('Md. Emon Elias', 'md emon elias')).toBe(true);
    expect(namesMatch('Md. Emon Elias', 'MD.EMON ELIAS')).toBe(true);
  });

  it('does not relax spelling or accept partial names', () => {
    expect(namesMatch('Mohammed Abdul Naeem', 'Mohammad Abdul Naeem')).toBe(
      false,
    );
    expect(namesMatch('Mohammed Abdul Naeem', 'Mohammed Naeem')).toBe(false);
  });

  it('never matches an empty roster name', () => {
    expect(namesMatch(' . ', '')).toBe(false);
  });
});
