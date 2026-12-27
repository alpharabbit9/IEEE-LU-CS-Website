import sanitizeHtml from 'sanitize-html';
import { RICH_TEXT_OPTIONS, richTextToPlain } from './rich-text.js';

const WORDS_PER_MINUTE = 200;
const EXCERPT_LENGTH = 200;

/**
 * The body of an article: rich text plus pictures and code (POST-02). A picture is kept only when it
 * is one of our own uploads, so a post can neither track its readers nor lose its pictures when
 * another website changes. Runs on write and on read, like `sanitizeRichText`.
 */
export function sanitizeArticle(html: string, imagePrefix: string): string {
  return sanitizeHtml(html, {
    ...RICH_TEXT_OPTIONS,
    allowedTags: [
      ...(RICH_TEXT_OPTIONS.allowedTags as string[]),
      'pre',
      'code',
      'hr',
      'img',
    ],
    allowedAttributes: {
      ...(RICH_TEXT_OPTIONS.allowedAttributes as Record<string, string[]>),
      img: ['src', 'alt'],
    },
    exclusiveFilter: ({ tag, attribs }) =>
      tag === 'img' && !isOwnImage(attribs.src, imagePrefix),
  }).trim();
}

/** Compared after parsing: `…/posts/../../elsewhere` starts right and points somewhere else. */
function isOwnImage(src: string | undefined, prefix: string): boolean {
  if (!src) return false;
  try {
    const { href, search, hash } = new URL(src);
    return href.startsWith(prefix) && !search && !hash && !href.includes('%');
  } catch {
    return false;
  }
}

/** Whether there is anything to read or look at. */
export const isEmptyArticle = (html: string): boolean =>
  !articleText(html) && !html.includes('<img');

export function readingTimeMinutes(html: string): number {
  const words = articleText(html).split(' ').filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** The opening of the text, cut between two words. Code is no introduction, so it is left out. */
export function excerptOf(html: string): string {
  const text = articleText(html.replace(/<pre>[\s\S]*?<\/pre>/g, ' '));
  if (text.length <= EXCERPT_LENGTH) return text;
  const cut = text.slice(0, EXCERPT_LENGTH);
  const end = cut.lastIndexOf(' ');
  return `${(end > 0 ? cut.slice(0, end) : cut).replace(/[\s.,;:–-]+$/, '')}…`;
}

const articleText = (html: string): string =>
  richTextToPlain(html.replaceAll('</pre>', '</pre> '));
