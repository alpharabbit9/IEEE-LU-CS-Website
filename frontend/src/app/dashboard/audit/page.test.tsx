import { forbidden } from 'next/navigation';
import type { Session } from '@/features/auth/types';
import { getDashboardAccess } from '@/features/dashboard/access';
import AuditLogPage from './page';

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
    slug: 'dee-dept',
    fullName: 'Dee Dept',
    preferredName: null,
    photoUrl: null,
    membershipStatus: 'ACTIVE',
  },
  roles: ['MEMBER', 'DEPARTMENT_ADMIN'],
  permissions,
  scopes: ['GALLERY'],
});

describe('/dashboard/audit (ADM-06)', () => {
  it('answers 403 to an admin without audit.read', async () => {
    access.mockResolvedValue({ status: 'granted', session: session([]) });
    await expect(AuditLogPage()).rejects.toThrow('forbidden');
    expect(forbidden).toHaveBeenCalled();
  });

  it('renders the activity log for audit.read', async () => {
    access.mockResolvedValue({
      status: 'granted',
      session: session(['audit.read']),
    });
    expect(await AuditLogPage()).not.toBeNull();
  });

  it('renders nothing when the layout already shows the API is down', async () => {
    access.mockResolvedValue({ status: 'unavailable' });
    expect(await AuditLogPage()).toBeNull();
  });
});
