import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  OPTIONAL_SERVER_ENV_NAMES,
  parseServerEnv,
  SERVER_ENV_NAMES,
} from './env';

const VALID = {
  API_BASE_URL: 'http://localhost:4000',
  NEXT_PUBLIC_SUPABASE_URL: 'https://project-ref.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
};

describe('parseServerEnv', () => {
  it('accepts the API origin and the Supabase project', () => {
    expect(parseServerEnv(VALID)).toEqual({
      ...VALID,
      APP_ENV: 'development',
      SITE_URL: 'http://localhost:3000',
    });
  });

  it('normalises a trailing slash away', () => {
    expect(
      parseServerEnv({ ...VALID, API_BASE_URL: 'https://api.example.org/' })
        .API_BASE_URL,
    ).toBe('https://api.example.org');
  });

  it('treats an empty PROXY_SHARED_SECRET as not set', () => {
    expect(
      parseServerEnv({ ...VALID, PROXY_SHARED_SECRET: '' }).PROXY_SHARED_SECRET,
    ).toBeUndefined();
  });

  it('asks a deployed copy for its own address and secret', () => {
    const production = { ...VALID, APP_ENV: 'production' };
    expect(() => parseServerEnv(production)).toThrow(/APP_ENV/);
    expect(() =>
      parseServerEnv({
        ...production,
        SITE_URL: 'https://chapter.example',
        PROXY_SHARED_SECRET: 'x'.repeat(32),
      }),
    ).not.toThrow();
  });

  it.each(
    SERVER_ENV_NAMES.filter(
      (name) => !OPTIONAL_SERVER_ENV_NAMES.includes(name),
    ),
  )('fails fast when %s is missing', (name) => {
    expect(() => parseServerEnv({ ...VALID, [name]: undefined })).toThrow(
      new RegExp(`Invalid environment configuration[\\s\\S]*${name}`),
    );
  });

  it.each([
    ['API_BASE_URL', 'not a URL', 'localhost:4000'],
    ['API_BASE_URL', 'not http(s)', 'ftp://localhost:4000'],
    ['API_BASE_URL', 'has a path', 'http://localhost:4000/api/v1'],
    ['API_BASE_URL', 'has a query string', 'http://localhost:4000/?x=1'],
    [
      'NEXT_PUBLIC_SUPABASE_URL',
      'has a path',
      'https://project-ref.supabase.co/auth/v1',
    ],
    ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'is empty', ''],
    ['PROXY_SHARED_SECRET', 'is short', 'too-short'],
    ['SITE_URL', 'has a path', 'https://example.org/site'],
    ['APP_ENV', 'is unknown', 'live'],
  ])('rejects %s when it %s', (name, _reason, value) => {
    expect(() => parseServerEnv({ ...VALID, [name]: value })).toThrow(
      new RegExp(name),
    );
  });

  it('never puts the rejected value in the error message', () => {
    expect(() =>
      parseServerEnv({
        ...VALID,
        API_BASE_URL: 'http://user:hunter2@host/secret-path',
      }),
    ).toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining('hunter2'),
      }),
    );
  });
});

describe('.env.example', () => {
  it('documents every variable the schema reads', () => {
    const example = readFileSync(
      path.join(process.cwd(), '.env.example'),
      'utf8',
    );

    for (const name of SERVER_ENV_NAMES) {
      expect(example).toMatch(new RegExp(`^${name}=`, 'm'));
    }
  });

  it('has no NEXT_PUBLIC_ variable that could expose a secret', () => {
    const example = readFileSync(
      path.join(process.cwd(), '.env.example'),
      'utf8',
    );

    expect(example).not.toMatch(
      /^NEXT_PUBLIC_.*(SECRET|SERVICE_ROLE|PASSWORD|PRIVATE)/im,
    );
  });
});
