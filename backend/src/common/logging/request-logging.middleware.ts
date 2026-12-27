import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { requestPath } from '../http/request-path.js';
import { JsonLogger } from './json-logger.service.js';
import { runWithRequestContext } from './request-context.js';

export const REQUEST_ID_HEADER = 'X-Request-Id';

// A caller may supply its own id (for example the Next.js proxy); anything unusual is replaced so
// it cannot forge log lines.
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;

/** Assigns every request an id, echoes it in the response, and logs one line when it finishes. */
export function requestLogging(logger: JsonLogger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const supplied = req.header(REQUEST_ID_HEADER);
    const requestId =
      supplied && SAFE_REQUEST_ID.test(supplied) ? supplied : randomUUID();
    const startedAt = process.hrtime.bigint();
    res.setHeader(REQUEST_ID_HEADER, requestId);

    res.on('finish', () => {
      const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      runWithRequestContext({ requestId }, () =>
        logger.log('request completed', {
          method: req.method,
          route: requestPath(req),
          status_code: res.statusCode,
          error_code: res.locals.errorCode as string | undefined,
          // An internal id, no personal data; undefined for visitors.
          user_id: req.principal?.userId,
          response_time_ms: Math.round(elapsedMs * 10) / 10,
        }),
      );
    });

    runWithRequestContext({ requestId }, next);
  };
}
