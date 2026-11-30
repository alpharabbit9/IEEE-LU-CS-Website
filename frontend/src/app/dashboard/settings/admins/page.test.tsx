import { forbidden } from 'next/navigation';
import type { Session } from '@/features/auth/types';
import { getDashboardAccess } from '@/features/dashboard/access';
import AdminAccountsPage from './page';

jest.mock('next/navigation', () => ({
  forbidden: jest.fn(() => {
    throw new Error('forbidden');
  }),
}));
jest.mock('@/features/dashboard/access', () => ({
  getDashboardAccess: jest.fn(),
}));
const access = jest.mocked(getDashboardAccess);

const session = (permissions: string[]): Session => ({
  member: {
    id: 'self',
    slug: 'sam-super',
    fullName: 'Sam Super',
    preferredName: null,
    photoUrl: null,
    membershipStatus: 'ACTIVE',
  },
  roles: ['MEMBER', 'EXECUTIVE_ADMIN'],
  permissions,
  scopes: [],
});

describe('/dashboard/settings/admins', () => {
  it('answers 403 to an admin without admin.manage', async () => {
    access.mockResolvedValue({ status: 'granted', session: session([]) });
    await expect(AdminAccountsPage()).rejects.toThrow('forbidden');
    expect(forbidden).toHaveBeenCalled();
  });

  it('renders the accounts view, told who is signed in, for admin.manage', async () => {
    access.mockResolvedValue({
      status: 'granted',
      session: session(['admin.manage']),
    });
    const page = await AdminAccountsPage();
    expect(page?.props).toEqual({ selfId: 'self' });
  });

  it('renders nothing when the layout already shows the API is down', async () => {
    access.mockResolvedValue({ status: 'unavailable' });
    expect(await AdminAccountsPage()).toBeNull();
  });
});
