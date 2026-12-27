import { describe, expect, it, jest } from '@jest/globals';
import {
  ArgumentsHost,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ErrorCode } from '../errors/error-codes.js';
import { validationException } from '../errors/validation-details.js';
import type { JsonLogger } from '../logging/json-logger.service.js';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function run(exception: unknown) {
  const json = jest.fn();
  const response = {
    locals: {},
    status: jest.fn().mockReturnThis(),
    json,
    getHeader: () => 'req-12345678',
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ originalUrl: '/api/v1/things?token=abc' }),
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;
  const logger = { error: jest.fn() } as unknown as JsonLogger;

  new AllExceptionsFilter(logger).catch(exception, host);

  return {
    response,
    body: json.mock.calls[0][0] as Record<string, unknown>,
    logger,
  };
}

describe('AllExceptionsFilter', () => {
  it('keeps a more specific known code carried on the exception (ADR 0005 §10)', () => {
    const { response, body } = run(
      new ForbiddenException({
        message: 'Outside your scope.',
        code: ErrorCode.RESOURCE_OUTSIDE_ADMIN_SCOPE,
      }),
    );

    expect(response.status).toHaveBeenCalledWith(403);
    expect(body).toMatchObject({
      statusCode: 403,
      code: ErrorCode.RESOURCE_OUTSIDE_ADMIN_SCOPE,
      message: 'Outside your scope.',
    });
  });

  it('ignores a code this application does not define and falls back to the status mapping', () => {
    const { body } = run(
      new ForbiddenException({ message: 'Nope.', code: 'MADE_UP_CODE' }),
    );

    expect(body.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('maps HttpExceptions to their status, a stable code and the standard envelope', () => {
    const { response, body } = run(new NotFoundException('Event not found'));

    expect(response.status).toHaveBeenCalledWith(404);
    expect(body).toMatchObject({
      statusCode: 404,
      code: ErrorCode.NOT_FOUND,
      message: 'Event not found',
      requestId: 'req-12345678',
      path: '/api/v1/things',
    });
    expect(typeof body.timestamp).toBe('string');
    expect(body).not.toHaveProperty('details');
  });

  it('uses the CONFLICT code for 409', () => {
    expect(run(new ConflictException()).body.code).toBe(ErrorCode.CONFLICT);
  });

  it('returns validation details for validation failures', () => {
    const { body } = run(
      validationException([
        {
          property: 'email',
          constraints: { isEmail: 'email must be an email' },
        },
        {
          property: 'address',
          children: [
            {
              property: 'city',
              constraints: { isString: 'city must be a string' },
            },
          ],
        },
      ]),
    );

    expect(body).toMatchObject({
      statusCode: 400,
      code: ErrorCode.VALIDATION_ERROR,
      message: 'Validation failed',
      details: [
        { field: 'email', messages: ['email must be an email'] },
        { field: 'address.city', messages: ['city must be a string'] },
      ],
    });
  });

  it('hides the details of unexpected errors and logs the stack server-side only', () => {
    const failure = new Error(
      'connection string postgresql://user:pw@host leaked',
    );
    const { response, body, logger } = run(failure);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(body).toMatchObject({
      statusCode: 500,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Internal server error',
    });
    expect(JSON.stringify(body)).not.toContain('postgresql://');
    expect(JSON.stringify(body)).not.toContain('at ');
    expect(logger.error).toHaveBeenCalledWith(
      'Unhandled exception',
      failure.stack,
      'AllExceptionsFilter',
    );
  });
});
