import { Injectable } from '@nestjs/common';
import type { Tx } from '../../submissions/content-adapter.js';
import { cleanTagName, tagSlug } from './tag-name.js';

/** Tags shared by posts and projects: rows, never a comma-separated text (schema.md §14.4). */
@Injectable()
export class TagsService {
  /**
   * Ids of these tags, creating the new ones. The first spelling of a tag is kept. Sorted by slug, so
   * two people saving the same new tags at once cannot wait for each other in a circle.
   */
  async ids(tx: Tx, names: readonly string[]): Promise<string[]> {
    const bySlug = new Map<string, string>();
    for (const name of names.map(cleanTagName).filter(Boolean)) {
      const slug = tagSlug(name);
      if (!bySlug.has(slug)) bySlug.set(slug, name);
    }
    if (bySlug.size === 0) return [];
    await tx.tag.createMany({
      data: [...bySlug]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([slug, name]) => ({ slug, name })),
      skipDuplicates: true,
    });
    const rows = await tx.tag.findMany({
      where: { slug: { in: [...bySlug.keys()] } },
      select: { id: true },
    });
    return rows.map(({ id }) => id);
  }
}
