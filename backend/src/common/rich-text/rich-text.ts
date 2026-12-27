import sanitizeHtml from 'sanitize-html';

/**
 * Rich text is stored as a small, sanitised HTML subset (ADR 0012 §1). The same function runs on
 * write and again on read, so a row changed outside the API still cannot reach a page unsafely.
 * Headings start at h3: the page owns h1 and h2.
 */
export const RICH_TEXT_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'p',
    'br',
    'strong',
    'em',
    'h3',
    'h4',
    'ul',
    'ol',
    'li',
    'blockquote',
    'a',
  ],
  allowedAttributes: { a: ['href', 'rel'] },
  allowedSchemes: ['https', 'http', 'mailto'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  transformTags: {
    b: 'strong',
    i: 'em',
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true),
  },
};

export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, RICH_TEXT_OPTIONS).trim();
}

/** The readable text of rich text: blocks separated by spaces, entities decoded. */
export function richTextToPlain(html: string): string {
  const spaced = html.replace(
    /<(?:br|\/(?:p|li|h3|h4|blockquote))\s*\/?>/gi,
    ' ',
  );
  return decodeEntities(
    sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} }),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

// sanitize-html escapes exactly these in text output.
function decodeEntities(text: string): string {
  return text
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&');
}
