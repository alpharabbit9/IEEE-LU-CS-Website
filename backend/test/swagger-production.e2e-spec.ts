import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-test-app.js';

// Must be set before AppModule loads.
process.env.NODE_ENV = 'production';
// Required in production (ADR 0015 §3); any long value does here.
process.env.PROXY_SHARED_SECRET = 'x'.repeat(32);

describe('Swagger in production mode', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(['/api/docs', '/api/docs-json'])(
    'does not serve %s',
    async (path) => {
      const response = await request(app.getHttpServer()).get(path).expect(404);

      expect(response.body).toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
      });
    },
  );
});
