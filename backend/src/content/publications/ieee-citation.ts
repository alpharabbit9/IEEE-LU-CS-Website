/** What a reference needs. Authors in the order they are printed. */
export interface Citable {
  title: string;
  authors: readonly string[];
  /** Code of a publication type. */
  type: string;
  venue: string;
  /** YYYY-MM-DD */
  publicationDate: string;
  doi: string | null;
}

const MONTHS =
  'Jan. Feb. Mar. Apr. May Jun. Jul. Aug. Sep. Oct. Nov. Dec.'.split(' ');

/** From this many authors on, IEEE style names the first one only. */
const ET_AL_FROM = 7;

/** A reference in IEEE style (PUB-05). Details we do not keep, such as pages, are left out. */
export function ieeeCitation(work: Citable): string {
  const [year, month] = work.publicationDate.split('-');
  const date =
    work.type === 'THESIS' ? year : `${MONTHS[Number(month) - 1]} ${year}`;
  // A title that ends with its own mark keeps it instead of the comma.
  const title = work.title.trim().replace(/[.,]+$/, '');
  const quoted = `“${title}${/[?!]$/.test(title) ? '' : ','}”`;
  return `${authorList(work.authors)}, ${quoted} ${source(work)}, ${date}${
    work.doi ? `, doi: ${work.doi}` : ''
  }.`;
}

function source({ type, venue }: Citable): string {
  if (type === 'CONFERENCE') return `in ${venue}`;
  if (type === 'POSTER') return `poster presented at ${venue}`;
  if (type === 'THESIS') return `thesis, ${venue}`;
  return venue;
}

function authorList(authors: readonly string[]): string {
  const names = authors.map(initialed);
  if (names.length >= ET_AL_FROM) return `${names[0]} et al.`;
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;
}

/** "Ada Mary Lovelace" → "A. M. Lovelace"; "Jean-Paul Sartre" → "J.-P. Sartre". */
function initialed(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.pop()!;
  const initials = words.map((word) =>
    word
      .split('-')
      .filter(Boolean)
      .map((part) => `${[...part][0].toUpperCase()}.`)
      .join('-'),
  );
  return [...initials, last].join(' ');
}
