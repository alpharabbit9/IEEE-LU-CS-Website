import { slugify } from '../common/text/slug.js';

export { slugCandidate } from '../common/text/slug.js';

/**
 * The slug base from a member's name (IA-01). Collision suffixes are added by `MembersService`,
 * which is the only place that knows what is already taken.
 */
export const slugifyName = (fullName: string): string =>
  slugify(fullName, 'member');
