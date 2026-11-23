/** Longest generated base slug, before any collision suffix. Keeps URLs and indexes sane. */
const MAX_BASE_LENGTH = 80;

/** Used when a name has no characters that survive normalisation (for example a name in a script
 * with no Latin transliteration). The collision suffix still makes it unique. */
const FALLBACK_BASE = 'member';

/**
 * Derives the slug base from a member's name (IA-01): lowercase ASCII words joined by hyphens.
 * Accents are folded (`José` → `jose`) so the URL stays typeable. Collision suffixes are added by
 * `MembersService`, which is the only place that knows what is already taken.
 */
export function slugifyName(fullName: string): string {
  const base = fullName
    .normalize('NFKD')
    // Strip the combining marks NFKD just separated out.
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_BASE_LENGTH)
    // Slicing can leave a trailing hyphen behind.
    .replace(/-+$/g, '');

  return base || FALLBACK_BASE;
}

/** The nth candidate for a base: `ada-lovelace`, then `ada-lovelace-2`, `-3`, … (IA-01). */
export function slugCandidate(base: string, attempt: number): string {
  return attempt === 1 ? base : `${base}-${attempt}`;
}
