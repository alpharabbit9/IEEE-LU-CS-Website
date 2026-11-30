import { safeNextPath } from './safe-next';

describe('safeNextPath', () => {
  it.each([
    ['/', '/'],
    ['/me', '/me'],
    ['/dashboard/events?page=2#top', '/dashboard/events?page=2#top'],
  ])('keeps the same-origin path %s', (value, expected) => {
    expect(safeNextPath(value)).toBe(expected);
  });

  it.each([
    ['protocol-relative URL', '//evil.example/path'],
    ['backslash trick', '/\\evil.example'],
    ['absolute URL', 'https://evil.example'],
    ['javascript URL', 'javascript:alert(1)'],
    ['relative path', 'dashboard'],
    ['tab inside the slashes', '/\t/evil.example'],
    ['newline inside the slashes', '/\n/evil.example'],
    ['empty string', ''],
    ['missing value', undefined],
    ['array from a repeated query parameter', ['/me', '/x']],
  ])('falls back to / for a %s', (_reason, value) => {
    expect(safeNextPath(value)).toBe('/');
  });
});
