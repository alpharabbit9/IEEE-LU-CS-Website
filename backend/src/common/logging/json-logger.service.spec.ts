import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import type { ConfigService } from '@nestjs/config';
import { JsonLogger } from './json-logger.service.js';
import { runWithRequestContext } from './request-context.js';

function createLogger(level: string): JsonLogger {
  return new JsonLogger({ get: () => level } as unknown as ConfigService<
    never,
    true
  >);
}

describe('JsonLogger', () => {
  let write: jest.SpiedFunction<typeof process.stdout.write>;

  const lastLine = (): Record<string, unknown> => {
    const [chunk] = write.mock.calls.at(-1) as [string];
    return JSON.parse(chunk) as Record<string, unknown>;
  };

  beforeEach(() => {
    write = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    write.mockRestore();
  });

  it('writes one JSON object per line with level, message, context and timestamp', () => {
    createLogger('info').log('hello', 'Bootstrap');

    expect(lastLine()).toMatchObject({
      level: 'info',
      message: 'hello',
      context: 'Bootstrap',
    });
    expect(typeof lastLine().timestamp).toBe('string');
    expect(write.mock.calls.at(-1)?.[0]).toMatch(/\n$/);
  });

  it('adds the request id when logging inside a request', () => {
    runWithRequestContext({ requestId: 'req-12345678' }, () =>
      createLogger('info').log('inside'),
    );

    expect(lastLine().request_id).toBe('req-12345678');
  });

  it('merges a trailing object as fields and redacts sensitive keys', () => {
    createLogger('info').log('login', {
      method: 'POST',
      password: 'hunter2',
      headers: { authorization: 'Bearer abc', accept: 'json' },
      SUPABASE_SERVICE_ROLE_KEY: 'srv',
    });

    const line = lastLine();
    expect(line.method).toBe('POST');
    expect(line.password).toBe('[REDACTED]');
    expect(line.headers).toEqual({
      authorization: '[REDACTED]',
      accept: 'json',
    });
    expect(line.SUPABASE_SERVICE_ROLE_KEY).toBe('[REDACTED]');
    expect(write.mock.calls.at(-1)?.[0]).not.toContain('hunter2');
  });

  it('puts the stack in its own field for errors', () => {
    createLogger('info').error('boom', 'Error: boom\n at x', 'Filter');

    expect(lastLine()).toMatchObject({
      level: 'error',
      stack: 'Error: boom\n at x',
      context: 'Filter',
    });
  });

  it('drops lines below the configured level', () => {
    createLogger('warn').log('quiet');
    createLogger('silent').error('quiet');
    expect(write).not.toHaveBeenCalled();

    createLogger('warn').warn('loud');
    expect(lastLine()).toMatchObject({ level: 'warn', message: 'loud' });
  });
});
