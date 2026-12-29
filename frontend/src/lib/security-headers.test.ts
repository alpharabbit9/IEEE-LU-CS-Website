import { contentSecurityPolicy } from './security-headers';

const policy = (over: object = {}) =>
  contentSecurityPolicy({
    nonce: 'abc',
    supabaseUrl: 'https://project.supabase.co',
    sentryDsn: undefined,
    isDevelopment: false,
    ...over,
  });

it('lets only scripts with this request’s nonce run', () => {
  expect(policy()).toContain(
    "script-src 'self' 'nonce-abc' 'strict-dynamic' 'wasm-unsafe-eval';",
  );
  expect(policy()).not.toContain(" 'unsafe-eval'");
  expect(policy()).toContain("frame-ancestors 'none'");
});

it('opens connections to storage and, when it is on, to monitoring', () => {
  expect(policy()).toContain("connect-src 'self' https://project.supabase.co;");
  expect(policy({ sentryDsn: 'https://key@o1.ingest.sentry.io/2' })).toContain(
    "connect-src 'self' https://project.supabase.co https://o1.ingest.sentry.io;",
  );
});
