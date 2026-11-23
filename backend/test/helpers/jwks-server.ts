import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

const JWKS_PATH = '/auth/v1/.well-known/jwks.json';

export interface JwksServer {
  /** Use as SUPABASE_URL; the verifier appends the well-known path itself. */
  origin: string;
  /** The key set to publish. Set after start, because the token issuer depends on `origin`. */
  serve: (jwks: unknown) => void;
  /** Simulates a provider outage: every key-set request gets this HTTP status. */
  fail: (status: number) => void;
  /** How many times the verifier actually fetched the key set (proves `jose` caches). */
  requestCount: () => number;
  close: () => Promise<void>;
}

/**
 * Serves a key set the way a Supabase project does, so the asymmetric path is exercised end to end
 * — real HTTP fetch, real caching — rather than through a stubbed key resolver.
 */
export async function startJwksServer(): Promise<JwksServer> {
  let requests = 0;
  let status = 200;
  let body = JSON.stringify({ keys: [] });

  const server = createServer((request, response) => {
    if (request.url !== JWKS_PATH) {
      response.writeHead(404).end();
      return;
    }
    requests++;
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(status === 200 ? body : '{"error":"unavailable"}');
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address() as AddressInfo;

  return {
    origin: `http://127.0.0.1:${port}`,
    serve: (jwks) => {
      status = 200;
      body = JSON.stringify(jwks);
    },
    fail: (failureStatus) => {
      status = failureStatus;
    },
    requestCount: () => requests,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
