import { slugify } from '../../src/common/text/slug.js';
import { DEMO_ACTOR, DEMO_ASSETS, demoId, type Tx } from './demo-ids.js';
import { DEMO_MEMBER_IDS } from './demo-members.js';
import {
  daysBefore,
  type DemoStatus,
  reviewedAt,
  submitted,
} from './demo-submissions.js';
import { demoTags, removeDemoTags } from './demo-tags.js';

interface DemoProject {
  title: string;
  summary: string;
  description: string;
  category: string;
  picture?: string;
  stack: string[];
  /** A number is a demo member, a text somebody from outside. */
  team: [person: number | string, role: string][];
  demo?: boolean;
  /** Days ago it began and ended. */
  dates: [start: number, end: number | null];
  daysAgo: number;
  status?: DemoStatus;
}

const PROJECTS: DemoProject[] = [
  {
    title: 'Surma Flood Watch',
    summary:
      'Low-cost water sensors along the river that warn a village by text message before the water arrives.',
    description:
      'Each post has an ultrasonic sensor, a small solar panel and a SIM card. It measures every ten minutes and sends the middle of five readings.\n\nA warning goes out only when two neighbouring posts agree, because a warning that comes for nothing is not read the next time.',
    category: 'hardware',
    picture: 'hackathon',
    stack: ['ESP32', 'C++', 'LoRa', 'PostgreSQL'],
    team: [
      [1, 'Team lead'],
      [2, 'Backend'],
      [5, 'Hardware'],
      ['Example Volunteer', 'Field tests'],
    ],
    demo: true,
    dates: [240, 60],
    daysAgo: 20,
  },
  {
    title: 'Bangla Handwriting Reader',
    summary:
      'Reads forms filled in by hand on an ordinary phone, without a connection.',
    description:
      'A large network taught a small one that fits on a phone. It reads single fields rather than whole pages, which is what an office needs.\n\nThe data set was collected on campus from people who agreed to share their handwriting.',
    category: 'ai-ml',
    picture: 'machine-learning',
    stack: ['Python', 'PyTorch', 'Android'],
    team: [
      [3, 'Model'],
      [4, 'Data set'],
    ],
    dates: [420, 130],
    daysAgo: 45,
  },
  {
    title: 'Bus Mate Sylhet',
    summary:
      'Shows when the next campus bus really comes, from the phones of the people already on it.',
    description:
      'Riders share their position for as long as they are on the bus. Nobody is followed before or after, and nothing is kept for longer than a day.',
    category: 'software',
    stack: ['TypeScript', 'Next.js', 'PostGIS'],
    team: [
      [6, 'Design and frontend'],
      [8, 'Backend'],
      [10, 'Maps'],
    ],
    demo: true,
    dates: [180, null],
    daysAgo: 70,
  },
  {
    title: 'Lab Seat Finder',
    summary:
      'A light above the door and a small page say how many lab seats are free.',
    description:
      'Two light barriers count people in and out. The count is off by one now and then, so it starts again every night.',
    category: 'hardware',
    picture: 'cloud-day',
    stack: ['Raspberry Pi', 'Python', 'MQTT'],
    team: [
      [5, 'Electronics'],
      [7, 'Software'],
    ],
    dates: [500, 420],
    daysAgo: 110,
  },
  {
    title: 'Code Clinic',
    summary:
      'Students bring a programming problem, another student sits down with them. The software finds the pair.',
    description:
      'It began as a paper list on a door. Today it matches by course, language and free hours, and asks both sides afterwards whether it helped.',
    category: 'startup',
    picture: 'web-workshop',
    stack: ['React', 'NestJS', 'PostgreSQL'],
    team: [
      [2, 'Founder'],
      [9, 'Community'],
      ['Example Mentor', 'Advice'],
    ],
    demo: true,
    dates: [300, null],
    daysAgo: 150,
  },
  {
    title: 'Password Habits on Campus',
    summary:
      'A survey of three hundred students on how they choose, keep and share their passwords.',
    description:
      'No password was asked for or stored. The result became the first hour of our security workshop.',
    category: 'research',
    stack: ['R', 'LaTeX'],
    team: [[6, 'Survey and analysis']],
    dates: [90, 20],
    daysAgo: 3,
    status: 'SUBMITTED',
  },
];

const FIRST_SUBMISSION = 201;
const TAGS = [...new Set(PROJECTS.flatMap(({ stack }) => stack))];

export async function loadProjects(tx: Tx, today: Date): Promise<void> {
  const categories = new Map(
    (await tx.projectCategory.findMany()).map(({ slug, id }) => [slug, id]),
  );
  for (const [index, project] of PROJECTS.entries()) {
    const id = demoId('project', index + 1);
    const slug = `demo-${slugify(project.title, 'project')}`;
    const date = daysBefore(today, project.daysAgo);
    const status = project.status ?? 'APPROVED';
    const [start, end] = project.dates;
    await tx.project.create({
      data: {
        id,
        slug,
        title: project.title,
        summary: project.summary,
        description: project.description,
        categoryId: categories.get(project.category)!,
        coverUrl: project.picture
          ? `${DEMO_ASSETS}/events/${project.picture}.webp`
          : null,
        repoUrl: `https://example.com/code/${slug}`,
        demoUrl: project.demo ? `https://example.com/try/${slug}` : null,
        startedAt: daysBefore(today, start),
        completedAt: end === null ? null : daysBefore(today, end),
        status,
        createdBy: DEMO_ACTOR,
        ...reviewedAt(status, date),
        team: {
          create: project.team.map(([person, role], order) => ({
            role,
            displayOrder: order,
            ...(typeof person === 'number'
              ? { memberId: demoId('member', person) }
              : { externalName: person }),
          })),
        },
        tags: {
          create: (await demoTags(tx, project.stack)).map((tagId) => ({
            tagId,
          })),
        },
      },
    });
    await submitted(tx, {
      number: FIRST_SUBMISSION + index,
      contentType: 'PROJECT',
      contentId: id,
      person: project.team[0][0] as number,
      status,
      date,
    });
  }
}

/** A demo person also leaves the team of a project somebody added by hand. */
export async function removeProjects(tx: Tx): Promise<void> {
  await tx.project.deleteMany({ where: { createdBy: DEMO_ACTOR } });
  await tx.projectMember.deleteMany({
    where: { memberId: { in: DEMO_MEMBER_IDS } },
  });
  await removeDemoTags(tx, TAGS);
}
