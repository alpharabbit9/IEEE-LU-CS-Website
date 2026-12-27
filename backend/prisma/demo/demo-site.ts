import type { Tx } from './demo-ids.js';

/** Marks a row as ours. Saving a value in the dashboard replaces it and it is kept from then on. */
const MARK = 'Example value (demo data).';

/** Clearly made up: example.org belongs to nobody and the links lead to the front pages. */
const DETAILS: Record<string, string> = {
  'chapter.email': 'chapter@example.org',
  'chapter.address':
    'Example address: Room 000, Leading University, Sylhet, Bangladesh',
  'chapter.university': 'Leading University',
  'chapter.location': 'Sylhet, Bangladesh',
  'chapter.facebook': 'https://www.facebook.com/',
  'chapter.linkedin': 'https://www.linkedin.com/',
  'chapter.github': 'https://github.com/',
  'footer.copyright': 'Example copyright line: change it under Site details.',
};

/** Only what nobody has filled in yet. */
export async function loadSite(tx: Tx): Promise<void> {
  const present = await tx.siteSetting.findMany({
    where: { key: { in: Object.keys(DETAILS) } },
    select: { key: true },
  });
  const taken = new Set(present.map(({ key }) => key));
  await tx.siteSetting.createMany({
    data: Object.entries(DETAILS)
      .filter(([key]) => !taken.has(key))
      .map(([key, value]) => ({ key, value, description: MARK })),
  });
}

export async function removeSite(tx: Tx): Promise<void> {
  await tx.siteSetting.deleteMany({
    where: {
      key: { in: Object.keys(DETAILS) },
      description: MARK,
      updatedBy: null,
    },
  });
}
