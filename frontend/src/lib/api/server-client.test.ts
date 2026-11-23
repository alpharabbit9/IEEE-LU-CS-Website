/**
 * @jest-environment node
 */
import { apiGet, ApiError } from './server-client';

function respond(status: number, body: string) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(body, { status }));
}

describe('apiGet', () => {
  beforeAll(() => {
    process.env.API_BASE_URL = 'http://localhost:4000';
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
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    );
  });

  it('throws an ApiError carrying the status and the error envelope', async () => {
    const envelope = {
      statusCode: 503,
      code: 'INTERNAL_ERROR',
      message: 'nope',
    };
    respond(503, JSON.stringify(envelope));

    await expect(apiGet('/health')).rejects.toMatchObject({
      name: 'ApiError',
      status: 503,
      body: envelope,
    });
  });

  it('still throws an ApiError when the failing response is not JSON', async () => {
    respond(502, '<html>Bad gateway</html>');

    const failure = await apiGet('/health').catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ status: 502, body: null });
  });
});
