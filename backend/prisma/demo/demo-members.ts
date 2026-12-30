import { DEMO_ASSETS, demoId, type Tx } from './demo-ids.js';

type Status = 'ACTIVE' | 'ALUMNI';
type Person = [
  name: string,
  batch: number,
  status: Status,
  department: string,
  bio: string,
];

const CSE = 'Computer Science & Engineering';
const EEE = 'Electrical & Electronic Engineering';

/** Made-up people with drawn portraits; person N has the picture person-NN.webp. */
export const DEMO_PEOPLE: Person[] = [
  [
    'Nadia Rahman',
    58,
    'ACTIVE',
    CSE,
    'Builds accessible web interfaces and runs the front-end study group.',
  ],
  [
    'Maliha Chowdhury',
    58,
    'ACTIVE',
    CSE,
    'Backend developer who enjoys databases more than is healthy.',
  ],
  [
    'Priya Das',
    59,
    'ACTIVE',
    CSE,
    'Working on Bangla language models for her thesis.',
  ],
  [
    'Rumana Akter',
    59,
    'ACTIVE',
    EEE,
    'Embedded systems, drones and far too many sensors.',
  ],
  [
    'Tasnim Jahan',
    60,
    'ACTIVE',
    CSE,
    'Designs posters by day and user interfaces by night.',
  ],
  [
    'Farhana Islam',
    55,
    'ALUMNI',
    CSE,
    'Former chapter member, now a software engineer in Dhaka.',
  ],
  [
    'Sadia Karim',
    56,
    'ALUMNI',
    CSE,
    'Data analyst who still answers questions about SQL.',
  ],
  [
    'Rafi Ahmed',
    58,
    'ACTIVE',
    CSE,
    'Competitive programmer and organiser of the weekly contest.',
  ],
  [
    'Arif Hossain',
    58,
    'ACTIVE',
    CSE,
    'Cloud and Linux enthusiast. Automates everything twice.',
  ],
  [
    'Imran Khan',
    59,
    'ACTIVE',
    CSE,
    'Mobile developer with three apps and one user.',
  ],
  [
    'Sabbir Alam',
    59,
    'ACTIVE',
    EEE,
    'Robotics team member, happiest with a soldering iron.',
  ],
  [
    'Fahim Shahriar',
    60,
    'ACTIVE',
    CSE,
    'Learning security by breaking his own projects.',
  ],
  [
    'Mehedi Hasan',
    60,
    'ACTIVE',
    CSE,
    'Writes about algorithms in plain language.',
  ],
  [
    'Tanvir Siddique',
    60,
    'ACTIVE',
    CSE,
    'Photographer of the chapter and part-time game developer.',
  ],
  [
    'Zarif Chowdhury',
    61,
    'ACTIVE',
    CSE,
    'First-year member looking for a hackathon team.',
  ],
  [
    'Shuvo Roy',
    61,
    'ACTIVE',
    CSE,
    'Open-source contributor who fixes typos first.',
  ],
  ['Asif Mahmud', 54, 'ALUMNI', CSE, 'Graduate student in computer vision.'],
  [
    'Nahid Sarker',
    55,
    'ALUMNI',
    EEE,
    'Network engineer and mentor for new members.',
  ],
];

export const DEMO_MEMBER_IDS = DEMO_PEOPLE.map((_, index) =>
  demoId('member', index + 1),
);

const date = (text: string) => new Date(`${text}T00:00:00.000Z`);

export async function loadMembers(tx: Tx): Promise<void> {
  const statuses = new Map(
    (await tx.membershipStatus.findMany()).map(({ code, id }) => [code, id]),
  );
  for (const [index, person] of DEMO_PEOPLE.entries()) {
    const [fullName, batch, status, department, bio] = person;
    const membershipStatusId = statuses.get(status);
    if (!membershipStatusId) throw new Error('Run the seed first.');
    const handle = fullName.toLowerCase().replace(/ /g, '-');
    // The first batches joined earlier; two years after graduation is close enough for a demo.
    const joined = 2016 + Math.floor((batch - 48) * 0.7);
    await tx.member.create({
      data: {
        id: DEMO_MEMBER_IDS[index],
        slug: `demo-${handle}`,
        fullName,
        photoUrl: `${DEMO_ASSETS}/members/person-${String(index + 1).padStart(2, '0')}.webp`,
        bio,
        university: 'Leading University',
        department,
        batch: String(batch),
        joiningDate: date(`${joined}-02-01`),
        alumniSince: status === 'ALUMNI' ? date(`${joined + 4}-01-15`) : null,
        ieeeMembershipStatus: 'Student Member',
        membershipStatusId,
        links: {
          create: [
            { type: 'GITHUB', url: 'https://github.com/', displayOrder: 0 },
            {
              type: 'LINKEDIN',
              url: 'https://www.linkedin.com/',
              displayOrder: 1,
            },
            {
              type: 'FACEBOOK',
              url: 'https://www.facebook.com/',
              displayOrder: 2,
            },
          ],
        },
      },
    });
  }
}

export async function removeMembers(tx: Tx): Promise<void> {
  const where = { memberId: { in: DEMO_MEMBER_IDS } };
  // A real event may name a demo person as speaker: the event stays, the link goes.
  await tx.eventSpeaker.updateMany({ where, data: { memberId: null } });
  await tx.eventParticipation.deleteMany({ where });
  await tx.eventRegistration.updateMany({ where, data: { memberId: null } });
  await tx.memberLink.deleteMany({ where });
  await tx.membershipStatusHistory.deleteMany({ where });
  await tx.member.deleteMany({ where: { id: { in: DEMO_MEMBER_IDS } } });
}
