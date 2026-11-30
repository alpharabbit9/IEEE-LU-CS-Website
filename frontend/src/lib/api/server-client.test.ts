/**
 * @jest-environment node
 */
import { ApiError } from './api-error';
import { apiGet, apiRequest } from './server-client';

function respond(status: number, body: string) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(body, { status }));
}

describe('server API client', () => {
  beforeAll(() => {
    process.env.API_BASE_URL = 'http://localhost:4000';
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project-ref.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calls the versioned API under API_BASE_URL and returns the parsed body', async () => {
    const fetchSpy = respond(200, JSON.stringify({ status: 'ok', db: 'up' }));

    await expect(apiGet('/health')).resolves.toEqual({
      status: 'ok',
      db: 'up',
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:4000/api/v1/health',
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json' },
      }),
    );
  });

  it('sends a JSON body and the bearer token when given', async () => {
    const fetchSpy = respond(201, JSON.stringify({ slug: 'jane-doe' }));

    await apiRequest('/accounts', {
      method: 'POST',
      body: { a: 1 },
      accessToken: 'token-123',
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:4000/api/v1/accounts',
      expect.objectContaining({
        method: 'POST',
        body: '{"a":1}',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-123',
        },
      }),
    );
  });

  it('throws an ApiError carrying the status, the envelope and its code', async () => {
    const envelope = {
      statusCode: 422,
      code: 'INVALID_IEEE_ID',
      message: 'nope',
      requestId: null,
    };
    respond(422, JSON.stringify(envelope));

    const failure = await apiGet('/health').catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({
      status: 422,
      body: envelope,
      code: 'INVALID_IEEE_ID',
    });
  });

  it('still throws an ApiError when the failing response is not JSON', async () => {
    respond(502, '<html>Bad gateway</html>');

    const failure = await apiGet('/health').catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ status: 502, body: null, code: undefined });
  });
});
