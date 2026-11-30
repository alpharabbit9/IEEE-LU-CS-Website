import { describe, expect, it } from '@jest/globals';
import { isNavigationUrl } from './navigation-url.js';

describe('isNavigationUrl', () => {
  it.each([
    '/',
    '/events',
    '/about#mission',
    '/events?year=2026',
    'https://www.ieee.org',
    'https://computer.org/membership',
  ])('accepts %s', (url) => {
    expect(isNavigationUrl(url)).toBe(true);
  });

  it.each([
    '',
    'events',
    '//evil.example',
    '/\\evil.example',
    '/a b',
    '/tab\there',
    'http://ieee.org',
    'javascript:alert(1)',
    'mailto:cs@example.org',
    'data:text/html,hi',
    'https://user:pass@ieee.org',
    'https://',
    `/${'a'.repeat(2048)}`,
  ])('refuses %j', (url) => {
    expect(isNavigationUrl(url)).toBe(false);
  });

  it('refuses non-strings', () => {
    expect(isNavigationUrl(null)).toBe(false);
    expect(isNavigationUrl(42)).toBe(false);
  });
});
