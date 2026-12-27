import { DEMO_ACTOR, demoId, type Tx } from './demo-ids.js';
import { DEMO_MEMBER_IDS } from './demo-members.js';

type Status = 'APPROVED' | 'SUBMITTED' | 'UNDER_REVIEW';

/** Person, category (slug of the seed), title, rank, event, issuer, months ago, description. */
const ACHIEVEMENTS: [
  person: number,
  category: string,
  title: string,
  rank: string | null,
  event: string | null,
  issuer: string | null,
  monthsAgo: number,
  description: string,
  status?: Status,
][] = [
  [
    1,
    'hackathon',
    'Flood alert network on cheap sensors',
    '1st place',
    'National Hackathon',
    'Example Tech Council',
    2,
    'A team of four built sensors that warn villages along the Surma before the water arrives.',
  ],
  [
    3,
    'publication',
    'Reading Bangla handwriting with small neural networks',
    'Best paper',
    'Example Conference on Computing',
    'Example Conference on Computing',
    4,
    'The model runs on a phone without a connection and reads forms filled in by hand.',
  ],
  [
    10,
    'competition-win',
    'Inter-university programming contest',
    'Runner-up',
    'Sylhet Division Programming Contest',
    'Example University',
    5,
    'Nine of eleven problems solved in five hours.',
  ],
  [
    2,
    'scholarship',
    'Merit scholarship for the final year',
    null,
    null,
    'Example Education Trust',
    7,
    'Given to twelve students across the country for their grades and their work in the community.',
  ],
  [
    8,
    'chapter-award',
    'Volunteer of the year',
    null,
    'Annual General Meeting',
    'IEEE CS LU SB Chapter',
    9,
    'Ran six events in one session and trained the volunteers who took over.',
  ],
  [
    6,
    'conference-presentation',
    'Teaching recursion with paper folding',
    null,
    'Example Education Symposium',
    'Example Education Symposium',
    14,
    'A talk on a workshop that got first-year students to draw their own fractals.',
  ],
  [
    12,
    'certification',
    'Cloud practitioner certificate',
    null,
    null,
    'Example Cloud Academy',
    16,
    'Prepared together with the study group of the chapter.',
  ],
  [
    7,
    'research',
    'Undergraduate research grant',
    null,
    null,
    'Example Research Fund',
    20,
    'Six months of funding to measure air quality around the campus.',
  ],
  [
    5,
    'award',
    'Campus photo of the year',
    'Finalist',
    'Example Photo Week',
    'Example Photo Club',
    3,
    'Taken in the last hour of our 24-hour hackathon.',
    'SUBMITTED',
  ],
  [
    9,
    'external-achievement',
    'Half marathon for the flood relief fund',
    null,
    'Example City Run',
    null,
    1,
    'Raised money together with eleven other members.',
    'UNDER_REVIEW',
  ],
];

const idsOf = (kind: 'achievement' | 'submission') =>
  ACHIEVEMENTS.map((_, index) => demoId(kind, index + 1));

export async function loadAchievements(tx: Tx, today: Date): Promise<void> {
  const categories = new Map(
    (await tx.achievementCategory.findMany()).map(({ slug, id }) => [slug, id]),
  );
  for (const [index, row] of ACHIEVEMENTS.entries()) {
    const [person, category, title, rank, eventName, issuer, monthsAgo] = row;
    const [, , , , , , , description, status = 'APPROVED'] = row;
    const date = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - monthsAgo, 12),
    );
    const reviewed =
      status === 'APPROVED'
        ? { reviewedBy: DEMO_ACTOR, reviewedAt: date }
        : null;
    const id = demoId('achievement', index + 1);
    await tx.achievement.create({
      data: {
        id,
        memberId: demoId('member', person),
        title,
        categoryId: categories.get(category)!,
        rank,
        eventName,
        issuer,
        achievementDate: date,
        description,
        status,
        ...(reviewed && { reviewedBy: DEMO_ACTOR, publishedAt: date }),
      },
    });
    await tx.submission.create({
      data: {
        id: demoId('submission', index + 1),
        contentType: 'ACHIEVEMENT',
        contentId: id,
        authorMemberId: demoId('member', person),
        status,
        submittedAt: date,
        ...reviewed,
        history: {
          create: { toStatus: status, changedBy: DEMO_ACTOR, changedAt: date },
        },
      },
    });
  }
}

/** Also what was added to a demo person by hand, or the person could not be deleted. */
export async function removeAchievements(tx: Tx): Promise<void> {
  const where = {
    OR: [
      { id: { in: idsOf('submission') } },
      { authorMemberId: { in: DEMO_MEMBER_IDS } },
    ],
  };
  await tx.submissionStatusHistory.deleteMany({ where: { submission: where } });
  await tx.submission.deleteMany({ where });
  await tx.achievement.deleteMany({
    where: {
      OR: [
        { id: { in: idsOf('achievement') } },
        { memberId: { in: DEMO_MEMBER_IDS } },
      ],
    },
  });
}
