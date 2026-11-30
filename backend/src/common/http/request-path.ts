import type { Request } from 'express';

/**
 * The full path the client asked for, without the query string (which may carry personal data).
 * `request.path` is unusable here: inside Nest's sub-routers and mounted handlers it is relative
 * and loses the `/api` prefix.
 */
export function requestPath(request: Pick<Request, 'originalUrl'>): string {
  return request.originalUrl.split('?')[0];
}
