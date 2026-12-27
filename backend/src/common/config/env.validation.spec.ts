import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { describe, expect, it } from '@jest/globals';
import { validateEnv } from './env.validation.js';

const VALID = {
  FRONTEND_ORIGIN: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://user:secret@localhost:5432/db',
  SUPABASE_URL: 'https://project-ref.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
};

describe('validateEnv', () => {
  it('accepts a minimal environment and applies defaults', () => {
    const env = validateEnv(VALID);

    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      THROTTLE_TTL_MS: 60000,
      THROTTLE_LIMIT: 100,
      LOG_LEVEL: 'info',
      FRONTEND_ORIGIN: 'http://localhost:3000',
      SUPABASE_JWT_AUDIENCE: 'authenticated',
    });
  });

  it('treats an empty SUPABASE_JWT_ISSUER as unset, so the default issuer applies', () => {
    expect(
      validateEnv({ ...VALID, SUPABASE_JWT_ISSUER: '' }).SUPABASE_JWT_ISSUER,
    ).toBeUndefined();
    expect(
      validateEnv({
        ...VALID,
        SUPABASE_JWT_ISSUER: 'https://auth.example.org/auth/v1',
      }).SUPABASE_JWT_ISSUER,
    ).toBe('https://auth.example.org/auth/v1');
  });

  it('needs a sender once an email key is set, and treats empty email settings as unset', () => {
    expect(
      validateEnv({ ...VALID, RESEND_API_KEY: '', EMAIL_FROM: '' }),
    ).toMatchObject({ EMAIL_SINK_DIR: '.email-sink' });
    expect(() => validateEnv({ ...VALID, RESEND_API_KEY: 'key' })).toThrow(
      /EMAIL_FROM/,
    );
    for (const from of ['web@example.org', 'IEEE CS <web@example.org>']) {
      expect(
        validateEnv({ ...VALID, RESEND_API_KEY: 'key', EMAIL_FROM: from })
          .EMAIL_FROM,
      ).toBe(from);
    }
  });

  it('needs a long proxy secret in production only', () => {
    expect(() => validateEnv({ ...VALID, NODE_ENV: 'production' })).toThrow(
      /PROXY_SHARED_SECRET/,
    );
    expect(() =>
      validateEnv({ ...VALID, PROXY_SHARED_SECRET: 'short' }),
    ).toThrow(/PROXY_SHARED_SECRET/);
    expect(
      validateEnv({
        ...VALID,
        NODE_ENV: 'production',
        PROXY_SHARED_SECRET: 'x'.repeat(32),
      }).PROXY_SHARED_SECRET,
    ).toHaveLength(32);
  });

  it('starts from a copy of .env.example once its required values are filled in', () => {
    const example = parseEnv(
      readFileSync(path.join(process.cwd(), '.env.example'), 'utf8'),
    );

    expect(() =>
      validateEnv({
        ...example,
        DATABASE_URL: VALID.DATABASE_URL,
        SUPABASE_URL: VALID.SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY: VALID.SUPABASE_SERVICE_ROLE_KEY,
      }),
    ).not.toThrow();
  });

  it('refuses to start without SUPABASE_SERVICE_ROLE_KEY, so sign-up could not create accounts', () => {
    expect(() =>
      validateEnv({ ...VALID, SUPABASE_SERVICE_ROLE_KEY: undefined }),
    ).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
    expect(() =>
      validateEnv({ ...VALID, SUPABASE_SERVICE_ROLE_KEY: '' }),
    ).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });

  it('refuses to start without SUPABASE_URL, so no request could be authenticated', () => {
    expect(() => validateEnv({ ...VALID, SUPABASE_URL: undefined })).toThrow(
      /SUPABASE_URL/,
    );
  });

  it('converts numeric strings from the process environment', () => {
    expect(
      validateEnv({ ...VALID, PORT: '8080', THROTTLE_LIMIT: '5' }),
    ).toMatchObject({
      PORT: 8080,
      THROTTLE_LIMIT: 5,
    });
  });

  it('fails fast and names every missing required variable', () => {
    expect(() => validateEnv({})).toThrow(
      /FRONTEND_ORIGIN[\s\S]*DATABASE_URL|DATABASE_URL[\s\S]*FRONTEND_ORIGIN/,
    );
  });

  it.each([
    ['NODE_ENV', 'staging'],
    ['PORT', '0'],
    ['PORT', 'abc'],
    ['FRONTEND_ORIGIN', 'http://localhost:3000/some/path'],
    ['DATABASE_URL', 'mysql://localhost/db'],
    ['SUPABASE_URL', 'https://project-ref.supabase.co/auth/v1'],
    ['SUPABASE_URL', 'project-ref.supabase.co'],
    ['SUPABASE_JWT_AUDIENCE', ''],
    ['THROTTLE_LIMIT', '0'],
    ['LOG_LEVEL', 'verbose'],
  ])('rejects an invalid %s (%s)', (name, value) => {
    expect(() => validateEnv({ ...VALID, [name]: value })).toThrow(
      new RegExp(name),
    );
  });

  it('never puts values in the error message, because they may be secrets', () => {
    try {
      validateEnv({
        ...VALID,
        DATABASE_URL: 'mysql://user:hunter2-secret@host/db',
      });
      throw new Error('expected validateEnv to throw');
    } catch (error) {
      expect((error as Error).message).toContain('DATABASE_URL');
      expect((error as Error).message).not.toContain('hunter2-secret');
    }
  });

  it('is fully documented in .env.example', () => {
    const example = readFileSync(
      path.join(process.cwd(), '.env.example'),
      'utf8',
    );

    for (const name of Object.keys(validateEnv(VALID))) {
      expect(example).toMatch(new RegExp(`^${name}=`, 'm'));
    }
  });
});
