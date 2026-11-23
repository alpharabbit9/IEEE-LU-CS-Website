import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

const JWKS_PATH = '/auth/v1/.well-known/jwks.json';

export interface JwksServer {
  /** Use as SUPABASE_URL; the verifier appends the well-known path itself. */
  origin: string;
  /** How many times the verifier actually fetched the key set (proves `jose` caches). */
  requestCount: () => number;
  close: () => Promise<void>;
}

/**
 * Serves a key set the way a Supabase project does, so the asymmetric path is exercised end to end
 * — real HTTP fetch, real caching — rather than through a stubbed key resolver.
 */
export async function startJwksServer(jwks: unknown): Promise<JwksServer> {
  let requests = 0;
  const body = JSON.stringify(jwks);

  const server = createServer((request, response) => {
    if (request.url !== JWKS_PATH) {
      response.writeHead(404).end();
      return;
    }
    requests++;
    response.writeHead(200, { 'content-type': 'application/json' }).end(body);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address() as AddressInfo;

  return {
    origin: `http://127.0.0.1:${port}`,
    requestCount: () => requests,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
