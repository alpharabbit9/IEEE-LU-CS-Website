import type { PartnerType } from '../../src/generated/prisma/enums.js';
import { DEMO_ASSETS, demoId, type Tx } from './demo-ids.js';

type Row = [
  slug: string,
  name: string,
  type: PartnerType,
  description: string,
  from: number,
  to: number | null,
];

/** Made-up organisations. */
const PARTNERS: Row[] = [
  [
    'northbyte',
    'Northbyte',
    'INDUSTRY',
    'Software company that hosts our interns and funds the yearly hackathon.',
    2024,
    null,
  ],
  [
    'cloudloom',
    'Cloudloom',
    'INDUSTRY',
    'Cloud platform sharing credits and engineers for our workshops.',
    2025,
    null,
  ],
  [
    'pixelforge',
    'Pixelforge',
    'INDUSTRY',
    'Design studio behind our design sprints.',
    2025,
    null,
  ],
  [
    'devcircle-sylhet',
    'DevCircle Sylhet',
    'COMMUNITY',
    'Monthly meetups with developers from all over the city.',
    2023,
    null,
  ],
  [
    'open-source-sylhet',
    'Open Source Sylhet',
    'COMMUNITY',
    'Helps members make their first open-source contribution.',
    2024,
    null,
  ],
  [
    'delta-research-lab',
    'Delta Research Lab',
    'ACADEMIC',
    'Joint reading groups and thesis support.',
    2024,
    null,
  ],
  [
    'circuit-house',
    'Circuit House',
    'TECHNICAL',
    'Lends us robotics kits and lab time.',
    2025,
    null,
  ],
  [
    'firstlight-labs',
    'Firstlight Labs',
    'INDUSTRY',
    'Sponsored our first programming contest.',
    2021,
    2023,
  ],
];

const ids = PARTNERS.map((_, index) => demoId('partner', index + 1));

export async function loadPartners(tx: Tx): Promise<void> {
  await tx.partner.createMany({
    data: PARTNERS.map(
      ([slug, name, type, description, from, to], displayOrder) => ({
        id: ids[displayOrder],
        slug: `demo-${slug}`,
        name,
        type,
        description,
        logoUrl: `${DEMO_ASSETS}/partners/${slug}.webp`,
        website: 'https://example.com/',
        startDate: new Date(`${from}-01-01T00:00:00.000Z`),
        endDate: to ? new Date(`${to}-12-31T00:00:00.000Z`) : null,
        isFeatured: !to,
        displayOrder,
      }),
    ),
  });
}

export async function removePartners(tx: Tx): Promise<void> {
  await tx.partner.deleteMany({ where: { id: { in: ids } } });
}
