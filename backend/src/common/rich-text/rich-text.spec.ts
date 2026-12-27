import { describe, expect, it } from '@jest/globals';
import { richTextToPlain, sanitizeRichText } from './rich-text.js';

describe('sanitizeRichText', () => {
  it('keeps the formatting the editor offers', () => {
    const html =
      '<h3>Aims</h3><p>We <strong>teach</strong> and <em>learn</em>.</p><ul><li><p>One</p></li></ul><blockquote><p>Q</p></blockquote>';
    expect(sanitizeRichText(html)).toBe(html);
  });

  it.each([
    ['script tags', '<p>ok</p><script>alert(1)</script>'],
    ['inline handlers', '<p onclick="alert(1)">ok</p>'],
    ['image error handlers', '<p>ok</p><img src=x onerror=alert(1)>'],
    ['javascript links', '<p>ok</p><a href="javascript:alert(1)"></a>'],
    [
      'obfuscated javascript links',
      '<p>ok</p><a href="java\nscript:alert(1)"></a>',
    ],
    [
      'data links',
      '<p>ok</p><a href="data:text/html,<script>alert(1)</script>"></a>',
    ],
    [
      'svg payloads',
      '<p>ok</p><svg onload=alert(1)><script>alert(1)</script></svg>',
    ],
    ['iframes', '<p>ok</p><iframe src="https://evil.example"></iframe>'],
    ['styles', '<p style="position:fixed">ok</p><style>p{}</style>'],
  ])('removes %s', (_label, payload) => {
    const clean = sanitizeRichText(payload);
    expect(clean).toContain('<p>ok</p>');
    expect(clean).not.toMatch(
      /script|onclick|onerror|onload|javascript|data:|iframe|style|svg|img/i,
    );
  });

  it('keeps safe links, forces rel, and refuses protocol-relative ones', () => {
    expect(
      sanitizeRichText('<a href="https://ieee.org" target="_blank">IEEE</a>'),
    ).toBe('<a href="https://ieee.org" rel="noopener noreferrer">IEEE</a>');
    expect(sanitizeRichText('<a href="//evil.example">x</a>')).not.toContain(
      'href',
    );
  });

  it('is stable when run on its own output', () => {
    const once = sanitizeRichText('<p>A &amp; B <b>c</b> &lt;d&gt;</p>');
    expect(sanitizeRichText(once)).toBe(once);
  });
});

describe('richTextToPlain', () => {
  it('separates blocks and decodes entities', () => {
    expect(
      richTextToPlain(
        '<h3>Aims</h3><ul><li><p>R&amp;D</p></li><li>Two</li></ul>',
      ),
    ).toBe('Aims R&D Two');
    expect(richTextToPlain('<p></p>')).toBe('');
  });
});
