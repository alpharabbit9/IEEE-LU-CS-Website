import { DEMO_ASSETS, demoId, type Tx } from './demo-ids.js';

interface DemoEntry {
  title: string;
  description: string;
  /** Years back from this one, then month and day. */
  back: number;
  day: string;
  picture?: string;
  /** Position among the demo records of that kind, from 1. */
  event?: number;
  project?: number;
  achievement?: number;
  publication?: number;
}

/** Records are linked where there is one; an entry with an event takes the day of the event. */
const ENTRIES: DemoEntry[] = [
  {
    title: 'A chapter of our own',
    description:
      'Eleven students and one advisor sign the petition. Example entry.',
    back: 5,
    day: '04-12',
    picture: 'orientation',
  },
  {
    title: 'The first workshop',
    description:
      'Thirty seats, forty-six people, and a projector that gave up halfway.',
    back: 5,
    day: '09-03',
  },
  {
    title: 'A room with a door',
    description:
      'The department gives us a corner of the second-floor lab. We still have the key.',
    back: 4,
    day: '02-20',
    picture: 'linux-bootcamp',
  },
  {
    title: 'One hundred members',
    description: 'The hundredth card goes to a first-year who came by mistake.',
    back: 2,
    day: '10-08',
  },
  {
    title: 'First paper with our name on it',
    description: 'Written in the evenings, accepted on the second try.',
    back: 1,
    day: '03-15',
    publication: 1,
  },
  {
    title: 'A flood warning built by students',
    description: 'Three sensors, one bridge, and a lot of rain.',
    back: 1,
    day: '07-22',
    picture: 'machine-learning',
    project: 1,
  },
  {
    title: 'Five hours, eleven problems',
    description: 'The contest fills both labs for the first time.',
    back: 1,
    day: '11-02',
    picture: 'programming-contest',
    event: 6,
  },
  {
    title: 'A first place to bring home',
    description: 'The trophy stands on the shelf next to the coffee machine.',
    back: 0,
    day: '01-18',
    achievement: 1,
  },
];

const ids = ENTRIES.map((_, index) => demoId('history', index + 1));

export async function loadHistory(tx: Tx, today: Date): Promise<void> {
  for (const [index, entry] of ENTRIES.entries()) {
    const event = entry.event
      ? await tx.event.findUniqueOrThrow({
          where: { id: demoId('event', entry.event) },
          select: { id: true, startAt: true },
        })
      : null;
    const day =
      event?.startAt.toISOString().slice(0, 10) ??
      `${today.getUTCFullYear() - entry.back}-${entry.day}`;
    await tx.historyEntry.create({
      data: {
        id: ids[index],
        title: entry.title,
        description: entry.description,
        entryDate: new Date(`${day}T00:00:00Z`),
        year: Number(day.slice(0, 4)),
        imageUrl: entry.picture
          ? `${DEMO_ASSETS}/events/${entry.picture}.webp`
          : null,
        eventId: event?.id ?? null,
        projectId: entry.project ? demoId('project', entry.project) : null,
        achievementId: entry.achievement
          ? demoId('achievement', entry.achievement)
          : null,
        publicationId: entry.publication
          ? demoId('publication', entry.publication)
          : null,
      },
    });
  }
}

export async function removeHistory(tx: Tx): Promise<void> {
  await tx.historyEntry.deleteMany({ where: { id: { in: ids } } });
}
