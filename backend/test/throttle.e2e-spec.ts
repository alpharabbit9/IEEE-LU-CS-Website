import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-test-app.js';
import { ProbeController } from './helpers/probe.controller.js';

// Must be set before AppModule loads.
process.env.THROTTLE_LIMIT = '3';
process.env.THROTTLE_TTL_MS = '60000';

describe('Default rate limit', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers 429 with the standard envelope once the limit is exceeded', async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await request(app.getHttpServer()).get('/api/v1/probe/ping').expect(200);
    }

    const response = await request(app.getHttpServer())
      .get('/api/v1/probe/ping')
      .expect(429);

    expect(response.body).toMatchObject({
      statusCode: 429,
      code: 'RATE_LIMITED',
      requestId: response.headers['x-request-id'],
    });
    expect(response.headers['retry-after']).toBeDefined();
  });
});
