/**
 * @jest-environment node
 */
import { proxyToApi, type ProxyDependencies } from './proxy-handler';

const SITE = 'http://localhost:3000';
const API = 'http://localhost:4000';

function upstreamReturning(response: Response) {
  return jest.fn<Promise<Response>, Parameters<typeof fetch>>(() =>
    Promise.resolve(response),
  );
}

function deps(
  fetchImpl: ProxyDependencies['fetch'],
  token: string | null = 'access-token',
): ProxyDependencies {
  return {
    apiBaseUrl: API,
    getAccessToken: () => Promise.resolve(token),
    fetch: fetchImpl,
  };
}

function sentRequest(fetchMock: jest.Mock) {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return { url, init, headers: new Headers(init.headers) };
}

describe('proxyToApi', () => {
  it('forwards an allow-listed GET with its query, attaching the session token', async () => {
    const fetchMock = upstreamReturning(Response.json({ ok: true }));
    const request = new Request(`${SITE}/api/proxy/v1/me/session?x=1`, {
      headers: { accept: 'application/json', 'x-request-id': 'req-12345678' },
    });

    const response = await proxyToApi(
      request,
      ['v1', 'me', 'session'],
      deps(fetchMock),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const sent = sentRequest(fetchMock);
    expect(sent.url).toBe(`${API}/api/v1/me/session?x=1`);
    expect(sent.init.method).toBe('GET');
    expect(sent.headers.get('authorization')).toBe('Bearer access-token');
    expect(sent.headers.get('x-request-id')).toBe('req-12345678');
  });

  it('never forwards browser cookies or a browser-supplied Authorization header', async () => {
    const fetchMock = upstreamReturning(Response.json({}));
    const request = new Request(`${SITE}/api/proxy/v1/me/session`, {
      headers: {
        cookie: 'sb-access-token=secret; other=1',
        authorization: 'Bearer forged-by-the-page',
      },
    });

    await proxyToApi(request, ['v1', 'me', 'session'], deps(fetchMock, null));

    const sent = sentRequest(fetchMock);
    expect(sent.headers.get('cookie')).toBeNull();
    expect(sent.headers.get('authorization')).toBeNull();
  });

  it('passes no Set-Cookie or other upstream headers back to the browser', async () => {
    const upstream = new Response('{}', {
      status: 201,
      headers: {
        'content-type': 'application/json',
        'set-cookie': 'session=stolen',
        'x-powered-by': 'Express',
        'x-request-id': 'req-abcdefgh',
      },
    });
    const response = await proxyToApi(
      new Request(`${SITE}/api/proxy/v1/things`, {
        method: 'POST',
        headers: { 'sec-fetch-site': 'same-origin' },
        body: '{}',
      }),
      ['v1', 'things'],
      deps(upstreamReturning(upstream)),
    );

    expect(response.status).toBe(201);
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(response.headers.get('x-powered-by')).toBeNull();
    expect(response.headers.get('x-request-id')).toBe('req-abcdefgh');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it.each([
    ['another API version', ['v2', 'me']],
    ['the version alone', ['v1']],
    ['a parent-directory segment', ['v1', '..', 'admin']],
    ['a current-directory segment', ['v1', '.', 'me']],
    ['an encoded slash', ['v1', 'me%2Fsession']],
    ['a decoded slash', ['v1', 'me/session']],
    ['the backend docs', ['docs']],
  ])(
    'answers 404 for %s without calling the API',
    async (_reason, segments) => {
      const fetchMock = upstreamReturning(Response.json({}));
      const response = await proxyToApi(
        new Request(`${SITE}/api/proxy/x`),
        segments,
        deps(fetchMock),
      );
      expect(response.status).toBe(404);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  describe('cross-site protection for state-changing requests', () => {
    const post = (headers: Record<string, string>) =>
      new Request(`${SITE}/api/proxy/v1/things`, {
        method: 'POST',
        headers,
        body: '{}',
      });

    it.each([
      ['Sec-Fetch-Site: cross-site', { 'sec-fetch-site': 'cross-site' }],
      ['Sec-Fetch-Site: same-site', { 'sec-fetch-site': 'same-site' }],
      ['a foreign Origin', { origin: 'https://evil.example' }],
      ['no origin information at all', {}],
    ])('blocks a POST with %s', async (_reason, headers) => {
      const fetchMock = upstreamReturning(Response.json({}));
      const response = await proxyToApi(
        post(headers),
        ['v1', 'things'],
        deps(fetchMock),
      );
      expect(response.status).toBe(403);
      expect((await response.json()).code).toBe('CROSS_SITE_REQUEST_BLOCKED');
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([
      ['Sec-Fetch-Site: same-origin', { 'sec-fetch-site': 'same-origin' }],
      ['a matching Origin', { origin: SITE }],
    ])(
      'allows a POST with %s and forwards its body',
      async (_reason, headers) => {
        const fetchMock = upstreamReturning(Response.json({}));
        await proxyToApi(
          new Request(`${SITE}/api/proxy/v1/things`, {
            method: 'POST',
            headers: { ...headers, 'content-type': 'application/json' },
            body: '{"name":"x"}',
          }),
          ['v1', 'things'],
          deps(fetchMock),
        );
        const sent = sentRequest(fetchMock);
        expect(sent.init.method).toBe('POST');
        expect(new TextDecoder().decode(sent.init.body as ArrayBuffer)).toBe(
          '{"name":"x"}',
        );
        expect(sent.headers.get('content-type')).toBe('application/json');
      },
    );

    it('does not require origin information for a GET', async () => {
      const fetchMock = upstreamReturning(Response.json({}));
      const response = await proxyToApi(
        new Request(`${SITE}/api/proxy/v1/me/session`, {
          headers: { 'sec-fetch-site': 'cross-site' },
        }),
        ['v1', 'me', 'session'],
        deps(fetchMock),
      );
      expect(response.status).toBe(200);
    });
  });

  it('rejects a body over 1 MB', async () => {
    const fetchMock = upstreamReturning(Response.json({}));
    const response = await proxyToApi(
      new Request(`${SITE}/api/proxy/v1/things`, {
        method: 'POST',
        headers: { 'sec-fetch-site': 'same-origin' },
        body: 'x'.repeat(1_000_001),
      }),
      ['v1', 'things'],
      deps(fetchMock),
    );
    expect(response.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['forwards a 10 MB report', 10 * 1024 * 1024 + 500, 200],
    ['rejects an upload past the limit', 10 * 1024 * 1024 + 200_000, 413],
  ])('%s', async (_label, size, status) => {
    const contentType = 'multipart/form-data; boundary=x';
    const fetchMock = upstreamReturning(Response.json({}));
    const response = await proxyToApi(
      new Request(`${SITE}/api/proxy/v1/admin/partners/1/logo`, {
        method: 'POST',
        headers: {
          'sec-fetch-site': 'same-origin',
          'content-type': contentType,
        },
        body: new Uint8Array(size),
      }),
      ['v1', 'admin', 'partners', '1', 'logo'],
      deps(fetchMock),
    );
    expect(response.status).toBe(status);
  });

  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['made-up, 203.0.113.7', '203.0.113.7'],
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['2001:db8::1', '2001:db8::1'],
  ])('tells the API who is asking: %s', async (forwarded, expected) => {
    const fetchMock = upstreamReturning(Response.json({}));
    const send = (sharedSecret?: string) =>
      proxyToApi(
        new Request(`${SITE}/api/proxy/v1/things`, {
          headers: {
            'x-forwarded-for': forwarded,
            'x-client-ip': 'forged',
            'x-proxy-secret': 'forged',
          },
        }),
        ['v1', 'things'],
        { ...deps(fetchMock), sharedSecret },
      );
    const sent = (call: number) =>
      new Headers(
        (fetchMock.mock.calls as unknown as [string, RequestInit][])[call][1]
          .headers,
      );
    await send('s'.repeat(32));
    expect(sent(0).get('x-client-ip')).toBe(expected);
    expect(sent(0).get('x-proxy-secret')).toBe('s'.repeat(32));
    // Without a secret nothing is sent, least of all the browser's own claim.
    await send();
    expect(sent(1).get('x-client-ip')).toBeNull();
    expect(sent(1).get('x-proxy-secret')).toBeNull();
  });

  it('answers 502 when the API is unreachable and 504 when it times out', async () => {
    const unreachable = jest.fn(() =>
      Promise.reject(new TypeError('fetch failed')),
    );
    const timedOut = jest.fn(() =>
      Promise.reject(new DOMException('timed out', 'TimeoutError')),
    );
    const request = () => new Request(`${SITE}/api/proxy/v1/me/session`);

    expect(
      (await proxyToApi(request(), ['v1', 'me', 'session'], deps(unreachable)))
        .status,
    ).toBe(502);
    expect(
      (await proxyToApi(request(), ['v1', 'me', 'session'], deps(timedOut)))
        .status,
    ).toBe(504);
  });
});
