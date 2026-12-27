import { visitorHeaders } from './visitor';

const SECRET = 'a-shared-secret-for-tests-only-0123456789';
const from = (value?: string) =>
  new Headers(value ? { 'x-forwarded-for': value } : {});

describe('visitorHeaders', () => {
  it('names the last address, which the visitor cannot write', () => {
    expect(visitorHeaders(from('1.1.1.1, ::ffff:203.0.113.7'), SECRET)).toEqual(
      { 'x-client-ip': '203.0.113.7', 'x-proxy-secret': SECRET },
    );
  });

  it('says nothing without an address or a secret', () => {
    expect(visitorHeaders(from(), SECRET)).toEqual({});
    expect(visitorHeaders(from('203.0.113.7'), undefined)).toEqual({});
  });
});
