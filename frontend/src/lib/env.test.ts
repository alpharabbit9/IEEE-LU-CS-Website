import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseServerEnv, SERVER_ENV_NAMES } from './env';

describe('parseServerEnv', () => {
  it('accepts an API origin', () => {
    expect(parseServerEnv({ API_BASE_URL: 'http://localhost:4000' })).toEqual({
      API_BASE_URL: 'http://localhost:4000',
    });
  });

  it('normalises a trailing slash away', () => {
    expect(
      parseServerEnv({ API_BASE_URL: 'https://api.example.org/' }).API_BASE_URL,
    ).toBe('https://api.example.org');
  });

  it('fails fast when API_BASE_URL is missing', () => {
    expect(() => parseServerEnv({})).toThrow(
      /Invalid environment configuration[\s\S]*API_BASE_URL/,
    );
  });

  it.each([
    ['not a URL', 'localhost:4000'],
    ['not http(s)', 'ftp://localhost:4000'],
    ['has a path', 'http://localhost:4000/api/v1'],
    ['has a query string', 'http://localhost:4000/?x=1'],
  ])('rejects a value that is %s', (_reason, value) => {
    expect(() => parseServerEnv({ API_BASE_URL: value })).toThrow(
      /API_BASE_URL/,
    );
  });

  it('never puts the rejected value in the error message', () => {
    expect(() =>
      parseServerEnv({ API_BASE_URL: 'http://user:hunter2@host/secret-path' }),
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
