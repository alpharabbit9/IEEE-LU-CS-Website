import { describe, expect, it } from '@jest/globals';
import { chapterYear, chapterYearRange } from '../common/dates.js';
import { deriveEventStatus } from './event-status.js';

const startAt = new Date('2026-03-01T04:00:00.000Z');
const endAt = new Date('2026-03-01T08:00:00.000Z');

describe('deriveEventStatus (EVT-05)', () => {
  it.each([
    ['a moment before the start', '2026-03-01T03:59:59.999Z', 'UPCOMING'],
    ['exactly at the start', '2026-03-01T04:00:00.000Z', 'ONGOING'],
    ['in the middle', '2026-03-01T06:00:00.000Z', 'ONGOING'],
    ['exactly at the end', '2026-03-01T08:00:00.000Z', 'ONGOING'],
    ['a moment after the end', '2026-03-01T08:00:00.001Z', 'COMPLETED'],
  ])('%s', (_when, now, status) => {
    expect(deriveEventStatus(new Date(now), { startAt, endAt })).toBe(status);
  });
});

describe('chapter years', () => {
  it('turn over at midnight in Dhaka, not in London', () => {
    expect(chapterYear(new Date('2025-12-31T17:59:59Z'))).toBe(2025);
    expect(chapterYear(new Date('2025-12-31T18:00:00Z'))).toBe(2026);
    expect(chapterYearRange(2026).gte.toISOString()).toBe(
      '2025-12-31T18:00:00.000Z',
    );
  });
});
