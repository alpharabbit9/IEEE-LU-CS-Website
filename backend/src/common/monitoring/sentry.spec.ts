import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import * as Sentry from '@sentry/node';
import { runWithRequestContext } from '../logging/request-context.js';
import { reportError, startMonitoring } from './sentry.js';

// A real event sent to a stand-in for Sentry: what counts is what arrives there.
describe('error monitoring', () => {
  let server: Server;
  let received = '';

  beforeAll(async () => {
    server = createServer((req, res) => {
      req.on('data', (chunk: Buffer) => (received += chunk.toString()));
      req.on('end', () => res.end('{}'));
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
  });

  afterAll(async () => {
    await Sentry.close();
    server.close();
  });

  it('is silent without a DSN', () => {
    startMonitoring({ dsn: undefined, environment: 'test', release: 'r1' });
    expect(Sentry.isInitialized()).toBe(false);
    expect(() => reportError(new Error('x'))).not.toThrow();
  });

  it('sends the error with release and request id, and nothing personal', async () => {
    const { port } = server.address() as AddressInfo;
    startMonitoring({
      dsn: `http://public@127.0.0.1:${port}/1`,
      environment: 'staging',
      release: 'r1',
    });
    Sentry.setUser({ email: 'ada@example.org' });
    Sentry.addBreadcrumb({ message: 'SELECT secret' });
    runWithRequestContext({ requestId: 'req-12345678' }, () =>
      reportError(
        new Error('No mail to ada@example.org or +880 1711-123456 (row 42)'),
      ),
    );
    await Sentry.flush(5000);

    expect(received).toContain('No mail to [REMOVED] or [REMOVED] (row 42)');
    expect(received).toContain('"request_id":"req-12345678"');
    expect(received).toContain('"release":"r1"');
    expect(received).toContain('"environment":"staging"');
    expect(received).not.toMatch(/ada@example|1711|SELECT secret/);
  });
});
