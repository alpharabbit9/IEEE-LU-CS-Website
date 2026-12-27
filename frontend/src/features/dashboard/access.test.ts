import { forbidden, redirect } from 'next/navigation';
import type { Session } from '@/features/auth/types';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import { getAccessToken, isSignedIn } from '@/lib/auth/session';
import { getDashboardAccess } from './access';
import { hasAdminRole } from './roles';

// redirect() and forbidden() end rendering by throwing; the mocks throw something recognisable.
jest.mock('next/navigation', () => ({
  redirect: jest.fn((url: string) => {
    throw new Error(`redirect:${url}`);
  }),
  forbidden: jest.fn(() => {
    throw new Error('forbidden');
  }),
}));
jest.mock('@/lib/auth/session', () => ({
  isSignedIn: jest.fn(),
  getAccessToken: jest.fn(),
}));
jest.mock('@/lib/api/server-client', () => ({ apiRequest: jest.fn() }));

const isSignedInMock = jest.mocked(isSignedIn);
const getAccessTokenMock = jest.mocked(getAccessToken);
const apiRequestMock = jest.mocked(apiRequest);

function sessionWith(roles: string[]): Session {
  return {
    member: {
      id: 'member-id',
      slug: 'jane-doe',
      fullName: 'Jane Doe',
      preferredName: null,
      photoUrl: null,
      membershipStatus: 'ACTIVE',
    },
    roles,
    permissions: [],
    scopes: [],
  };
}

describe('hasAdminRole', () => {
  it.each([
    [['DEPARTMENT_ADMIN'], true],
    [['EXECUTIVE_ADMIN'], true],
    [['MEMBER', 'SUPER_ADMIN'], true],
    [['MEMBER'], false],
    [[], false],
  ])('%j → %s', (roles, expected) => {
    expect(hasAdminRole(roles)).toBe(expected);
  });
});

describe('getDashboardAccess', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    isSignedInMock.mockResolvedValue(true);
    getAccessTokenMock.mockResolvedValue('access-token');
  });

  it('sends a signed-out visitor to /login with the dashboard as next', async () => {
    isSignedInMock.mockResolvedValue(false);

    await expect(getDashboardAccess()).rejects.toThrow(
      'redirect:/login?next=%2Fdashboard',
    );
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it('fetches the principal with the session token', async () => {
    apiRequestMock.mockResolvedValue(sessionWith(['SUPER_ADMIN']));

    await getDashboardAccess();

    expect(apiRequestMock).toHaveBeenCalledWith('/me/session', {
      accessToken: 'access-token',
    });
  });

  it.each(['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'])(
    'grants %s',
    async (role) => {
      const session = sessionWith(['MEMBER', role]);
      apiRequestMock.mockResolvedValue(session);

      await expect(getDashboardAccess()).resolves.toEqual({
        status: 'granted',
        session,
      });
    },
  );

  it('gives a signed-in Member the 403 page, not a redirect (no loop)', async () => {
    apiRequestMock.mockResolvedValue(sessionWith(['MEMBER']));

    await expect(getDashboardAccess()).rejects.toThrow('forbidden');
    expect(forbidden).toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each([401, 403])(
    'gives the 403 page when the API answers %i (session without a live member)',
    async (status) => {
      apiRequestMock.mockRejectedValue(new ApiError(status, null));

      await expect(getDashboardAccess()).rejects.toThrow('forbidden');
      expect(redirect).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['a 500', new ApiError(500, null)],
    ['a 502', new ApiError(502, null)],
    ['a network failure', new TypeError('fetch failed')],
    ['a timeout', new DOMException('timed out', 'TimeoutError')],
  ])('reports the dashboard unavailable on %s', async (_label, failure) => {
    apiRequestMock.mockRejectedValue(failure);

    await expect(getDashboardAccess()).resolves.toEqual({
      status: 'unavailable',
    });
    expect(forbidden).not.toHaveBeenCalled();
  });
});
