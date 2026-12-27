/** Longest generated base slug, before any collision suffix. Keeps URLs and indexes sane. */
const MAX_BASE_LENGTH = 80;

/**
 * Lowercase ASCII words joined by hyphens. Accents are folded (`José` → `jose`) so the URL stays
 * typeable. `fallback` is used when nothing survives, for example for a name in a script with no
 * Latin transliteration; the collision suffix still makes it unique.
 */
export function slugify(text: string, fallback: string): string {
  const base = text
    .normalize('NFKD')
    // Strip the combining marks NFKD just separated out.
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_BASE_LENGTH)
    // Slicing can leave a trailing hyphen behind.
    .replace(/-+$/g, '');

  return base || fallback;
}

/** The nth candidate for a base: `ada-lovelace`, then `ada-lovelace-2`, `-3`, … (IA-01). */
export function slugCandidate(base: string, attempt: number): string {
  return attempt === 1 ? base : `${base}-${attempt}`;
}

/** The first free address for a text. Rows that were removed still hold theirs (IA-01). */
export async function freeSlug(
  text: string,
  fallback: string,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(text, fallback);
  for (let attempt = 1; ; attempt += 1) {
    const slug = slugCandidate(base, attempt);
    if (!(await isTaken(slug))) return slug;
  }
}
