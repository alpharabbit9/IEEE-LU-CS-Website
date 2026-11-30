import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-test-app.js';
import { ProbeController } from './helpers/probe.controller.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('HTTP hardening and request pipeline', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('security headers', () => {
    it('sends Helmet headers and hides x-powered-by', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/probe/ping')
        .expect(200);

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('CORS', () => {
    it('allows FRONTEND_ORIGIN', async () => {
      const response = await request(app.getHttpServer())
        .options('/api/v1/probe/ping')
        .set('Origin', 'http://localhost:3000')
        .set('Access-Control-Request-Method', 'GET');

      expect(response.headers['access-control-allow-origin']).toBe(
        'http://localhost:3000',
      );
    });

    it('never echoes another origin, so browsers block it', async () => {
      const response = await request(app.getHttpServer())
        .options('/api/v1/probe/ping')
        .set('Origin', 'https://evil.example')
        .set('Access-Control-Request-Method', 'GET');

      // The header always names the configured origin; a different caller origin never matches it.
      expect(response.headers['access-control-allow-origin']).toBe(
        'http://localhost:3000',
      );
    });
  });

  describe('request id', () => {
    it('generates one when the caller sends none', async () => {
      const response = await request(app.getHttpServer()).get(
        '/api/v1/probe/ping',
      );

      expect(response.headers['x-request-id']).toMatch(UUID);
    });

    it('keeps a well-formed id supplied by the caller', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/probe/ping')
        .set('X-Request-Id', 'proxy-request-0001');

      expect(response.headers['x-request-id']).toBe('proxy-request-0001');
    });

    it('is available to handler code after the JSON body is parsed, for log correlation', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/probe/request-id')
        .send({ some: 'body' })
        .expect(201);

      expect(response.body).toEqual({
        requestId: response.headers['x-request-id'],
      });
    });

    it('replaces an unsafe id so it cannot forge log lines', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/probe/ping')
        .set('X-Request-Id', 'bad id with spaces');

      expect(response.headers['x-request-id']).toMatch(UUID);
    });
  });

  describe('Swagger (non-production)', () => {
    it('serves the UI at /api/docs', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs')
        .expect(200);

      expect(response.headers['content-type']).toContain('text/html');
    });

    it('documents the health endpoint under /api/v1', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);

      const operation = (
        response.body as {
          paths: Record<
            string,
            { get: { responses: Record<string, unknown> } }
          >;
        }
      ).paths['/api/v1/health'].get;
      expect(Object.keys(operation.responses)).toEqual(
        expect.arrayContaining(['200', '429', '503']),
      );
    });
  });
});
