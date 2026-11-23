import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-test-app.js';
import { ProbeController } from './helpers/probe.controller.js';

describe('Error envelope', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers unknown routes with the standard 404 envelope', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/does-not-exist')
      .expect(404);

    expect(response.body).toEqual({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: expect.any(String),
      requestId: response.headers['x-request-id'],
      timestamp: expect.any(String),
      path: '/api/v1/does-not-exist',
    });
  });

  it.each(['/', '/does-not-exist', '/health'])(
    'answers %s, outside the /api prefix, with the same 404 envelope',
    async (path) => {
      const response = await request(app.getHttpServer()).get(path).expect(404);

      expect(response.headers['content-type']).toContain('application/json');
      expect(response.body).toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
        requestId: response.headers['x-request-id'],
        path,
      });
    },
  );

  it('answers an invalid body with 400 and one detail per invalid field', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/probe')
      .send({ name: 42, count: 0 })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      requestId: response.headers['x-request-id'],
    });
    expect(
      (response.body as { details: { field: string }[] }).details
        .map((detail) => detail.field)
        .sort(),
    ).toEqual(['count', 'name']);
  });

  it('rejects properties the DTO does not declare', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/probe')
      .send({ name: 'ok', count: 1, isAdmin: true })
      .expect(400);

    expect(response.body).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [
        { field: 'isAdmin', messages: ['property isAdmin should not exist'] },
      ],
    });
  });

  it('transforms and accepts a valid body', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/probe')
      .send({ name: 'ok', count: 2 })
      .expect(201);

    expect(response.body).toEqual({ name: 'ok', count: 2 });
  });

  it('answers malformed JSON with the 400 envelope', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/probe')
      .set('Content-Type', 'application/json')
      .send('{"name": ')
      .expect(400);

    expect(response.body).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.any(String),
      requestId: response.headers['x-request-id'],
    });
  });

  it('hides the cause of unexpected errors behind a generic 500', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/probe/boom')
      .expect(500);

    expect(response.body).toMatchObject({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
      requestId: response.headers['x-request-id'],
    });
    expect(response.text).not.toContain('internal detail');
    expect(response.text).not.toContain('stack');
  });
});
