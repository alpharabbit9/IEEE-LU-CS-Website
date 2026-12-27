import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  asErrorCode,
  codeForStatus,
  ErrorCode,
} from '../errors/error-codes.js';
import type { ErrorResponseDto } from '../errors/error-response.dto.js';
import { requestPath } from '../http/request-path.js';
import { JsonLogger } from '../logging/json-logger.service.js';
import { getRequestId } from '../logging/request-context.js';
import { reportError } from '../monitoring/sentry.js';
import { REQUEST_ID_HEADER } from '../logging/request-logging.middleware.js';

interface NormalisedError {
  status: number;
  code: ErrorCode;
  message: string;
  details?: ErrorResponseDto['details'];
}

/** Turns every thrown error into the standard envelope. Stack traces never leave the process. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: JsonLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const error = this.normalise(exception);

    if (error.status >= 500) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error('Unhandled exception', stack, AllExceptionsFilter.name);
      reportError(exception);
    }

    // Read by the request log.
    response.locals.errorCode = error.code;
    const body: ErrorResponseDto = {
      statusCode: error.status,
      code: error.code,
      message: error.message,
      ...(error.details && { details: error.details }),
      requestId:
        getRequestId() ??
        (response.getHeader(REQUEST_ID_HEADER) as string | undefined) ??
        null,
      timestamp: new Date().toISOString(),
      path: requestPath(request),
    };
    response.status(error.status).json(body);
  }

  private normalise(exception: unknown): NormalisedError {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const fields =
        typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
      const message = Array.isArray(fields.message)
        ? fields.message.join('; ')
        : fields.message;
      return {
        status,
        // A thrown exception may name a more specific code than the status implies, for example
        // INSUFFICIENT_PERMISSION rather than the generic FORBIDDEN (ADR 0005 §10).
        code: asErrorCode(fields.code) ?? codeForStatus(status),
        message: typeof message === 'string' ? message : exception.message,
        details: Array.isArray(fields.details)
          ? (fields.details as NormalisedError['details'])
          : undefined,
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Internal server error',
    };
  }
}
