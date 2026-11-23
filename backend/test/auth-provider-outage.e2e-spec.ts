import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-test-app.js';
import { type JwksServer, startJwksServer } from './helpers/jwks-server.js';
import {
  createTokenFactory,
  type TokenFactory,
} from './helpers/token-factory.js';

// When the provider's key set cannot be loaded, the answer is 503, not 401: the caller's session may
// be perfectly valid, and a 401 would make the frontend sign them out (ADR 0005 §11). Its own file,
// because the key-set URL is fixed when the app boots.
const SESSION = '/api/v1/me/session';

describe('Authentication when the signing keys cannot be loaded', () => {
  let app: INestApplication;
  let jwks: JwksServer;
  let tokens: TokenFactory;

  beforeAll(async () => {
    jwks = await startJwksServer();
    tokens = await createTokenFactory(
      `${jwks.origin}/auth/v1`,
      'authenticated',
      'attacker-chosen-shared-secret',
    );
    process.env.SUPABASE_URL = jwks.origin;
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const session = (token: string) =>
    request(app.getHttpServer())
      .get(SESSION)
      .set('Authorization', `Bearer ${token}`);

  it('answers 503 AUTH_PROVIDER_UNAVAILABLE when the key set responds with an error', async () => {
    jwks.fail(500);

    const response = await session(await tokens.asymmetric(randomUUID()));

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      code: 'AUTH_PROVIDER_UNAVAILABLE',
      message:
        'Sign-in cannot be verified right now. Please try again shortly.',
    });
    expect(jwks.requestCount()).toBeGreaterThanOrEqual(1);
  });

  it('still rejects a forged alg:none token with 401, without consulting the provider', async () => {
    const before = jwks.requestCount();

    const response = await session(tokens.unsigned(randomUUID()));

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('UNAUTHENTICATED');
    expect(jwks.requestCount()).toBe(before);
  });

  it('answers 503 when the provider cannot be reached at all', async () => {
    await jwks.close();

    const response = await session(await tokens.asymmetric(randomUUID()));

    expect(response.status).toBe(503);
    expect(response.body.code).toBe('AUTH_PROVIDER_UNAVAILABLE');
  });
});
