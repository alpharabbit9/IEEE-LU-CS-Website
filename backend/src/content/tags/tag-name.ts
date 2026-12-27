import { slugify } from '../../common/text/slug.js';

export const MAX_TAGS = 8;
export const MAX_TAG_LENGTH = 30;

/** "  Machine   Learning " and "machine learning" are one tag. */
export const cleanTagName = (name: string): string =>
  name
    .trim()
    .replace(/^#+(?=\w)/, '')
    .replace(/\s+/g, ' ');

/** `C`, `C++` and `C#` have to stay three different tags. */
export const tagSlug = (name: string): string =>
  slugify(
    cleanTagName(name).replaceAll('+', '-plus').replaceAll('#', '-sharp'),
    'tag',
  );
