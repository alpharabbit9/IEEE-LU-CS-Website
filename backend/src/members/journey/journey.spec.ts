import { describe, expect, it } from '@jest/globals';
import { composeJourney } from './journey.js';

const position = (title: string, startDate: string, team?: string) => ({
  title,
  team: team ?? null,
  session: '2025-2026',
  startDate,
  endDate: null,
  description: null,
  project: null,
  responsibilities: null,
});
const event = (title: string, startAt: string, ...roles: string[]) => ({
  slug: title.toLowerCase(),
  title,
  startAt,
  roles: roles.map((name) => ({ code: name.toUpperCase(), name })),
});
const won = (title: string, achievementDate: string, eventName: string) => ({
  id: title,
  title,
  category: { slug: 'award', name: 'Award' },
  rank: '1st',
  issuer: null,
  eventName,
  achievementDate,
  description: null,
  project: null,
});

describe('composeJourney', () => {
  it('puts everything on one line, earliest first', () => {
    const journey = composeJourney({
      positions: [
        position('Chair', '2026-01-05'),
        position('Member', '2025-01-01', 'Media'),
      ],
      participations: [
        // Just after midnight in Bangladesh is still the evening before in UTC.
        event('Night', '2026-01-04T18:30:00.000Z', 'Speaker', 'Judge'),
        event('First', '2025-06-01T04:00:00.000Z', 'Participant'),
      ],
      achievements: [won('First prize', '2026-01-05', 'Night')],
      certificates: [
        {
          title: 'Certificate for Speaking',
          type: 'SPEAKER',
          event: 'Night',
          issueDate: '2026-02-01',
          verificationCode: 'X',
        },
      ],
    });
    expect(journey.map(({ date, title }) => [date, title])).toEqual([
      ['2025-01-01', 'Member'],
      ['2025-06-01', 'First'],
      ['2026-01-05', 'Chair'],
      ['2026-01-05', 'Night'],
      ['2026-01-05', 'First prize'],
      ['2026-02-01', 'Certificate for Speaking'],
    ]);
    expect(journey[4]).toMatchObject({
      kind: 'ACHIEVEMENT',
      details: ['1st', 'Night'],
    });
    expect(journey[5]).toMatchObject({
      kind: 'CERTIFICATE',
      details: ['Night'],
    });
    expect(journey[0].details).toEqual(['Media', '2025-2026']);
    expect(journey[3]).toMatchObject({
      kind: 'PARTICIPATION',
      eventSlug: 'night',
      details: ['Speaker', 'Judge'],
    });
  });

  it('is empty without records', () => {
    expect(
      composeJourney({
        positions: [],
        participations: [],
        achievements: [],
        certificates: [],
      }),
    ).toEqual([]);
  });
});
