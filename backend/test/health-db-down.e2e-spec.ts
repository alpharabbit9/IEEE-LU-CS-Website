import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-test-app.js';

// Nothing listens on port 1, so the ping is refused at once. Must be set before AppModule loads.
process.env.DATABASE_URL = 'postgresql://nobody:nopass@127.0.0.1:1/none';

describe('GET /api/v1/health with an unreachable database', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers 503 with the database reported as down, and does not crash', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(503);

    expect(response.body).toEqual({
      status: 'error',
      db: 'down',
      timestamp: expect.any(String),
    });
  });
});
