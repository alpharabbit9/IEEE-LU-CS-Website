/**
 * The browser → NestJS forwarder behind `app/api/proxy/[...path]` (RD-06, ADR 0006 §8). It only
 * forwards: no business logic. What it guarantees:
 *
 * - only `/api/proxy/v1/**` is reachable, mapped to `<API_BASE_URL>/api/v1/**`;
 * - the session token from the HttpOnly cookie becomes `Authorization: Bearer`; a browser-sent
 *   `Authorization` or `Cookie` header is never forwarded, and no upstream `Set-Cookie` comes back;
 * - state-changing requests must come from this site (`Sec-Fetch-Site`, else `Origin`).
 */

const API_VERSION = 'v1';
const SAFE_SEGMENT = /^[A-Za-z0-9._~-]+$/;
const STATE_CHANGING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const FORWARDED_REQUEST_HEADERS = ['accept', 'content-type', 'x-request-id'];
const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'x-request-id',
  'retry-after',
];
const MAX_BODY_BYTES = 1_000_000;
const DEFAULT_TIMEOUT_MS = 10_000;

export interface ProxyDependencies {
  /** NestJS origin, for example http://localhost:4000. */
  apiBaseUrl: string;
  /** The signed-in user's access token, read from the cookie session; null when signed out. */
  getAccessToken: () => Promise<string | null>;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

function errorResponse(status: number, code: string, message: string) {
  return Response.json(
    {
      statusCode: status,
      code,
      message,
      requestId: null,
      timestamp: new Date().toISOString(),
    },
    { status, headers: { 'cache-control': 'no-store' } },
  );
}

function isAllowedPath(segments: readonly string[]): boolean {
  const [version, ...rest] = segments;
  return (
    version === API_VERSION &&
    rest.length > 0 &&
    segments.every(
      (segment) =>
        SAFE_SEGMENT.test(segment) && segment !== '.' && segment !== '..',
    )
  );
}

/** Browsers send Sec-Fetch-Site on every request; Origin covers the few that do not. */
function isSameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite !== null) return fetchSite === 'same-origin';
  const origin = request.headers.get('origin');
  return origin !== null && origin === new URL(request.url).origin;
}

async function readBody(
  request: Request,
): Promise<ArrayBuffer | undefined | 'too-large'> {
  if (request.method === 'GET' || request.method === 'HEAD') return undefined;
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return 'too-large';
  }
  const body = await request.arrayBuffer();
  return body.byteLength > MAX_BODY_BYTES ? 'too-large' : body;
}

export async function proxyToApi(
  request: Request,
  segments: readonly string[],
  deps: ProxyDependencies,
): Promise<Response> {
  if (!isAllowedPath(segments)) {
    return errorResponse(404, 'NOT_FOUND', 'No such API route.');
  }
  if (STATE_CHANGING.has(request.method) && !isSameOrigin(request)) {
    return errorResponse(
      403,
      'CROSS_SITE_REQUEST_BLOCKED',
      'Requests that change data must come from this site.',
    );
  }

  const body = await readBody(request);
  if (body === 'too-large') {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', 'The request is too large.');
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const token = await deps.getAccessToken();
  if (token) headers.set('authorization', `Bearer ${token}`);

  const { search } = new URL(request.url);
  const upstreamUrl = `${deps.apiBaseUrl}/api/${segments.join('/')}${search}`;

  let upstream: Response;
  try {
    upstream = await (deps.fetch ?? fetch)(upstreamUrl, {
      method: request.method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(deps.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === 'TimeoutError';
    return timedOut
      ? errorResponse(504, 'API_TIMEOUT', 'The server did not answer in time.')
      : errorResponse(
          502,
          'API_UNREACHABLE',
          'The server could not be reached.',
        );
  }

  const responseHeaders = new Headers({ 'cache-control': 'no-store' });
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value !== null) responseHeaders.set(name, value);
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
