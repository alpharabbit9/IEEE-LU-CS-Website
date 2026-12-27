import { Prisma } from '../generated/prisma/client.js';

/**
 * Matches a part of the name, or a name spelled almost like it ("Rahmn" finds "Rahman"). Both sides
 * can use the trigram index (schema.md §29).
 */
export function nameMatches(search: string): Prisma.Sql {
  const part = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
  return Prisma.sql`(m.full_name ILIKE ${part} OR m.preferred_name ILIKE ${part} OR ${search} <% m.full_name)`;
}
