import { authCookieOptions } from './cookie-options';

describe('authCookieOptions', () => {
  const env = process.env as Record<string, string | undefined>;
  const originalNodeEnv = env.NODE_ENV;

  afterEach(() => {
    env.NODE_ENV = originalNodeEnv;
  });

  it('forces HttpOnly, SameSite=Lax and Path=/ even when Supabase asks otherwise', () => {
    expect(
      authCookieOptions({
        httpOnly: false,
        sameSite: 'none',
        path: '/somewhere',
        maxAge: 3600,
      }),
    ).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: false,
      maxAge: 3600,
    });
  });

  it('marks cookies Secure in production', () => {
    env.NODE_ENV = 'production';
    expect(authCookieOptions().secure).toBe(true);
  });
});
