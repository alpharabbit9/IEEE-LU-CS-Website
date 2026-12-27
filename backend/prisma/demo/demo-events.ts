import { chapterYear } from '../../src/common/dates.js';
import { DEMO_ACTOR, DEMO_ASSETS, demoId, type Tx } from './demo-ids.js';
import { DEMO_PEOPLE } from './demo-members.js';

interface DemoEvent {
  /** Also the picture. */
  key: string;
  title: string;
  category: string;
  /** Days from today; negative is past. */
  day: number;
  /** Bangladesh time. */
  hour: number;
  hours: number;
  /** Null means online. */
  venue: string | null;
  summary: string;
  topics: string[];
  /** Numbers of demo members, and guests as "Name, role". */
  speakers?: (number | string)[];
  partners?: number[];
  report?: string;
}

export const DEMO_EVENTS: DemoEvent[] = [
  {
    key: 'machine-learning',
    title: 'Machine Learning from Scratch',
    category: 'workshop',
    day: 0,
    hour: 0,
    hours: 47,
    venue: 'Computer Lab 2',
    summary:
      'Two days of building a small neural network by hand, one line at a time.',
    topics: [
      'Vectors, gradients and why they matter',
      'Training your first model',
      'Reading results honestly',
    ],
    speakers: [3, 'Dr. Kamrul Azad, Researcher at Delta Research Lab'],
    partners: [6],
  },
  {
    key: 'hackathon',
    title: 'Code for Sylhet Hackathon',
    category: 'hackathon',
    day: 12,
    hour: 9,
    hours: 24,
    venue: 'Main Auditorium',
    summary: 'Teams of four, one night and one real problem from the city.',
    topics: [
      'Form a team and choose a problem',
      'Mentor rounds through the night',
      'Five-minute demos and prizes',
    ],
    speakers: [8, 9],
    partners: [1, 2, 4],
  },
  {
    key: 'cloud-day',
    title: 'Cloud Day: Ship It for Free',
    category: 'training',
    day: 19,
    hour: 14,
    hours: 3,
    venue: 'Room 501',
    summary:
      'Take a project from your laptop to a public address without paying anything.',
    topics: [
      'Containers in plain words',
      'Deploying from Git',
      'Keeping an eye on it',
    ],
    speakers: [9],
    partners: [2],
  },
  {
    key: 'career-talk',
    title: 'Your First Year as an Engineer',
    category: 'webinar',
    day: 26,
    hour: 15,
    hours: 2,
    venue: null,
    summary:
      'Alumni talk about interviews, first jobs and what they would do differently.',
    topics: [
      'Interviews that went wrong',
      'Working in a team',
      'Open questions',
    ],
    speakers: [6, 18],
  },
  {
    key: 'mobile-development',
    title: 'Build an App in a Weekend',
    category: 'workshop',
    day: 40,
    hour: 10,
    hours: 6,
    venue: 'Computer Lab 1',
    summary: 'From an empty project to an app on your own phone.',
    topics: [
      'Screens and navigation',
      'Saving data on the phone',
      'Sharing your app',
    ],
    speakers: [10],
  },
  {
    key: 'programming-contest',
    title: 'Intra-University Programming Contest',
    category: 'competition',
    day: -18,
    hour: 10,
    hours: 5,
    venue: 'Computer Lab 1 & 2',
    summary: 'Nine problems, five hours and 42 teams.',
    topics: ['Individual warm-up', 'Main contest', 'Editorial and prizes'],
    speakers: [8],
    partners: [1],
    report:
      '<p>42 teams took part and every team solved at least one problem. Problem F stayed unsolved until the last ten minutes.</p><p>The editorial session afterwards ran so long that we now hold one every month.</p>',
  },
  {
    key: 'web-workshop',
    title: 'Modern Web Workshop',
    category: 'workshop',
    day: -45,
    hour: 10,
    hours: 6,
    venue: 'Computer Lab 2',
    summary: 'Semantic HTML, modern CSS and a site that works for everyone.',
    topics: [
      'Pages that make sense without styles',
      'Layout without tears',
      'Testing with a keyboard',
    ],
    speakers: [1, 5],
    partners: [3],
    report:
      '<p>Sixty participants published their first page before lunch.</p><ul><li>38 people joined the front-end study group</li><li>12 projects are now online</li></ul>',
  },
  {
    key: 'research-seminar',
    title: 'How to Read a Research Paper',
    category: 'seminar',
    day: -75,
    hour: 14,
    hours: 2,
    venue: 'Seminar Hall',
    summary: 'Three passes, one page of notes and no fear of formulas.',
    topics: [
      'The three-pass method',
      'Taking useful notes',
      'Asking the right questions',
    ],
    speakers: ['Dr. Kamrul Azad, Researcher at Delta Research Lab', 17],
    partners: [6],
  },
  {
    key: 'linux-bootcamp',
    title: 'Linux Bootcamp',
    category: 'workshop',
    day: -130,
    hour: 10,
    hours: 7,
    venue: 'Computer Lab 1',
    summary: 'Make friends with the terminal in one day.',
    topics: [
      'Files, pipes and permissions',
      'Writing small scripts',
      'Remote machines',
    ],
    speakers: [9, 16],
    partners: [5],
  },
  {
    key: 'design-sprint',
    title: 'Design Sprint with Pixelforge',
    category: 'training',
    day: -190,
    hour: 10,
    hours: 6,
    venue: 'Room 302',
    summary: 'Sketch, test and throw away: five ideas in a single day.',
    topics: [
      'Understanding a user',
      'Paper prototypes',
      'Testing with strangers',
    ],
    speakers: [5],
    partners: [3],
  },
  {
    key: 'cyber-security',
    title: 'Capture the Flag Night',
    category: 'competition',
    day: -290,
    hour: 17,
    hours: 5,
    venue: 'Computer Lab 2',
    summary: 'Twenty puzzles about security, from easy to unfair.',
    topics: ['Web', 'Cryptography', 'Forensics'],
    speakers: [12],
    report:
      '<p>17 of 20 flags were found. The team of first-year students came second.</p>',
  },
  {
    key: 'orientation',
    title: 'Welcome Day for New Members',
    category: 'orientation',
    day: -400,
    hour: 11,
    hours: 3,
    venue: 'Main Auditorium',
    summary: 'Meet the committee, find a project and get your first badge.',
    topics: ['What the chapter does', 'Meet the teams', 'Snacks'],
    speakers: [7],
  },
];

export const DEMO_EVENT_IDS = DEMO_EVENTS.map((_, index) =>
  demoId('event', index + 1),
);

const HOUR = 3_600_000;
const DHAKA = 6 * HOUR;

/** Dates count from the day the data is loaded, so there is always something coming up. */
export function demoStart({ day, hour }: DemoEvent, today: Date): Date {
  const midnight =
    Math.floor((today.getTime() + DHAKA) / (24 * HOUR)) * 24 * HOUR - DHAKA;
  return new Date(midnight + (day * 24 + hour) * HOUR);
}

export async function loadEvents(tx: Tx, today: Date): Promise<void> {
  const categories = await tx.eventCategory.findMany({
    orderBy: { displayOrder: 'asc' },
  });
  if (categories.length === 0) throw new Error('Run the seed first.');
  for (const [index, event] of DEMO_EVENTS.entries()) {
    const startAt = demoStart(event, today);
    // Categories belong to the chapter and may have been renamed: any one will do then.
    const category =
      categories.find(({ slug }) => slug === event.category) ?? categories[0];
    await tx.event.create({
      data: {
        id: DEMO_EVENT_IDS[index],
        slug: `demo-${event.key}-${chapterYear(startAt)}`,
        title: event.title,
        summary: event.summary,
        description: `<p>${event.summary}</p><h3>What to expect</h3><ul>${event.topics
          .map((topic) => `<li>${topic}</li>`)
          .join(
            '',
          )}</ul><p>No experience needed. Bring a laptop and a friend.</p>`,
        categoryId: category.id,
        bannerUrl: `${DEMO_ASSETS}/events/${event.key}.webp`,
        startAt,
        endAt: new Date(startAt.getTime() + event.hours * HOUR),
        venue: event.venue,
        isOnline: event.venue === null,
        onlineUrl: event.venue === null ? 'https://example.com/' : null,
        reportContent: event.report ?? null,
        publishedAt: new Date(Math.min(startAt.getTime(), today.getTime())),
        createdBy: DEMO_ACTOR,
        updatedBy: DEMO_ACTOR,
        speakers: { create: (event.speakers ?? []).map(toSpeaker) },
        partners: {
          create: (event.partners ?? []).map((number) => ({
            partnerId: demoId('partner', number),
          })),
        },
      },
    });
  }
}

function toSpeaker(speaker: number | string, displayOrder: number) {
  if (typeof speaker === 'number') {
    return {
      memberId: demoId('member', speaker),
      name: DEMO_PEOPLE[speaker - 1][0],
      designation: 'Chapter member',
      displayOrder,
    };
  }
  const comma = speaker.indexOf(', ');
  return {
    name: speaker.slice(0, comma),
    designation: speaker.slice(comma + 2),
    displayOrder,
  };
}

export async function removeEvents(tx: Tx): Promise<void> {
  const where = { eventId: { in: DEMO_EVENT_IDS } };
  await tx.eventParticipation.deleteMany({ where });
  await tx.eventRegistration.deleteMany({ where });
  await tx.eventSpeaker.deleteMany({ where });
  await tx.event.deleteMany({ where: { id: { in: DEMO_EVENT_IDS } } });
}
