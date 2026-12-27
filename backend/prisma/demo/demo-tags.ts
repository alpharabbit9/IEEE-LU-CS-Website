import { tagSlug } from '../../src/content/tags/tag-name.js';
import type { Tx } from './demo-ids.js';

/** Ids of these tags; those that do not exist yet are created. */
export async function demoTags(tx: Tx, names: string[]): Promise<string[]> {
  const slugs = names.map(tagSlug);
  await tx.tag.createMany({
    data: names.map((name) => ({ name, slug: tagSlug(name) })),
    skipDuplicates: true,
  });
  const rows = await tx.tag.findMany({ where: { slug: { in: slugs } } });
  return rows.map(({ id }) => id);
}

/** Only tags nothing real uses. */
export async function removeDemoTags(tx: Tx, names: string[]): Promise<void> {
  await tx.tag.deleteMany({
    where: {
      slug: { in: names.map(tagSlug) },
      posts: { none: {} },
      projects: { none: {} },
    },
  });
}
