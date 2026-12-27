import { describe, expect, it } from '@jest/globals';
import { trustedClientIp } from './client-ip.js';

const SECRET = 'a-shared-secret-for-tests-only-0123456789';

describe('trustedClientIp', () => {
  it.each(['203.0.113.7', '2001:db8::1'])('believes the proxy: %s', (ip) => {
    expect(
      trustedClientIp({ 'x-client-ip': ip, 'x-proxy-secret': SECRET }, SECRET),
    ).toBe(ip);
  });

  it.each([
    ['no secret sent', { 'x-client-ip': '203.0.113.7' }, SECRET],
    [
      'a wrong secret',
      { 'x-client-ip': '203.0.113.7', 'x-proxy-secret': 'nope' },
      SECRET,
    ],
    [
      'no secret configured',
      { 'x-client-ip': '203.0.113.7', 'x-proxy-secret': '' },
      undefined,
    ],
    [
      'something that is not an address',
      { 'x-client-ip': 'me', 'x-proxy-secret': SECRET },
      SECRET,
    ],
  ])('ignores the header with %s', (_case, headers, configured) => {
    expect(trustedClientIp(headers, configured)).toBeNull();
  });
});
