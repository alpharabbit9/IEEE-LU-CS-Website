import { describe, expect, it } from '@jest/globals';
import {
  excerptOf,
  isEmptyArticle,
  readingTimeMinutes,
  sanitizeArticle,
} from './article.js';

const OWN = 'https://files.example.org/public-assets/posts/';
const clean = (html: string) => sanitizeArticle(html, OWN);

describe('sanitizeArticle', () => {
  it('keeps code as text, also when it looks like a page', () => {
    const html =
      '<pre><code>if (a &lt; b) &lt;script&gt;alert(1)&lt;/script&gt;</code></pre>';
    expect(clean(html)).toBe(html);
  });

  it.each([
    '<pre><code><script>alert(1)</script></code></pre>',
    '<pre onclick="alert(1)"><code onmouseover="alert(1)">x</code></pre>',
    '<img src="x" onerror="alert(1)">',
    `<img src="${OWN}a.webp" onerror="alert(1)" style="position:fixed">`,
    '<iframe src="https://evil.example"></iframe>',
    '<svg onload="alert(1)"></svg>',
  ])('makes %s harmless', (html) => {
    expect(clean(html)).not.toMatch(
      /script|onerror|onclick|onmouse|onload|style|iframe|svg/,
    );
  });

  it('keeps our own pictures and drops every other one', () => {
    expect(clean(`<img src="${OWN}a.webp" alt="A robot" />`)).toBe(
      `<img src="${OWN}a.webp" alt="A robot" />`,
    );
    for (const src of [
      'https://evil.example/pixel.gif',
      'javascript:alert(1)',
      'data:image/svg+xml;base64,PHN2Zz4=',
      '//evil.example/a.webp',
      `${OWN}../partners/a.webp`,
      `${OWN}%2e%2e/partners/a.webp`,
      `${OWN}a.webp?reader=1`,
      'https://files.example.org.evil.example/public-assets/posts/a.webp',
    ]) {
      expect(clean(`<p>x</p><img src="${src}">`)).toBe('<p>x</p>');
    }
  });
});

describe('what is worked out from the text', () => {
  it('counts whole minutes, at least one', () => {
    expect(readingTimeMinutes('<p>Hi</p>')).toBe(1);
    expect(readingTimeMinutes(`<p>${'word '.repeat(401)}</p>`)).toBe(3);
  });

  it('starts with the prose and ends between two words', () => {
    expect(
      excerptOf('<pre><code>npm i</code></pre><p>Hello &amp; welcome</p>'),
    ).toBe('Hello & welcome');
    const long = excerptOf(`<p>${'reading '.repeat(60)}</p>`);
    expect(long).toMatch(/reading…$/);
    expect(long.length).toBeLessThanOrEqual(201);
  });

  it('knows an empty article', () => {
    expect(isEmptyArticle('<p> </p><p></p>')).toBe(true);
    expect(isEmptyArticle(`<p></p><img src="${OWN}a.webp">`)).toBe(false);
  });
});
