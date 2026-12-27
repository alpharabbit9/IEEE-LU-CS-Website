import { EventEmitter } from 'node:events';
import { describe, expect, it, jest } from '@jest/globals';
import type { NextFunction, Request, Response } from 'express';
import type { JsonLogger } from './json-logger.service.js';
import { getRequestId } from './request-context.js';
import { requestLogging } from './request-logging.middleware.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function run(headers: Record<string, string> = {}) {
  const log = jest.fn();
  const res = Object.assign(new EventEmitter(), {
    locals: {},
    statusCode: 200,
    setHeader: jest.fn(),
  });
  const req = {
    method: 'GET',
    originalUrl: '/api/v1/things?token=abc',
    header: (name: string) => headers[name.toLowerCase()],
  };
  let idDuringNext: string | undefined;
  const next = jest.fn(() => {
    idDuringNext = getRequestId();
  });

  requestLogging({ log } as unknown as JsonLogger)(
    req as unknown as Request,
    res as unknown as Response,
    next as unknown as NextFunction,
  );

  return { log, res, next, idDuringNext: () => idDuringNext };
}

describe('requestLogging', () => {
  it('generates an id, echoes it and exposes it to the rest of the request', () => {
    const { res, next, idDuringNext } = run();

    const [, id] = res.setHeader.mock.calls[0] as [string, string];
    expect(id).toMatch(UUID);
    expect(next).toHaveBeenCalledTimes(1);
    expect(idDuringNext()).toBe(id);
  });

  it('keeps a well-formed caller id and replaces an unsafe one', () => {
    expect(
      run({ 'x-request-id': 'proxy-request-0001' }).res.setHeader,
    ).toHaveBeenCalledWith('X-Request-Id', 'proxy-request-0001');

    const [, replaced] = run({ 'x-request-id': 'bad id\nforged line' }).res
      .setHeader.mock.calls[0] as [string, string];
    expect(replaced).toMatch(UUID);
  });

  it('logs one line when the response finishes, with the full path and no query string', () => {
    const { log, res } = run({ 'x-request-id': 'proxy-request-0001' });
    expect(log).not.toHaveBeenCalled();

    res.statusCode = 404;
    res.emit('finish');

    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith('request completed', {
      method: 'GET',
      route: '/api/v1/things',
      status_code: 404,
      response_time_ms: expect.any(Number),
    });
  });
});
