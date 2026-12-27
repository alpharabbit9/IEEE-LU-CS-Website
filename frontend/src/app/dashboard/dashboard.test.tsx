import { render, screen } from '@testing-library/react';
import type { Session } from '@/features/auth/types';
import { getDashboardAccess } from '@/features/dashboard/access';
import DashboardLayout from './layout';
import DashboardLoading from './loading';
import DashboardOverviewPage from './page';

jest.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));
// The widget has its own tests; here only whether the Overview shows it matters.
jest.mock('@/features/events/components/admin/upcoming-events', () => ({
  UpcomingEvents: () => <p>Upcoming events widget</p>,
}));
jest.mock('@/features/audit/components/recent-activity', () => ({
  RecentActivity: () => <div data-testid="recent-activity" />,
}));
jest.mock('@/features/dashboard/access', () => ({
  ...jest.requireActual('@/features/dashboard/access'),
  getDashboardAccess: jest.fn(),
}));
const getDashboardAccessMock = jest.mocked(getDashboardAccess);

const session: Session = {
  member: {
    id: 'member-id',
    slug: 'jane-doe',
    fullName: 'Jane Q. Doe',
    preferredName: 'Jane',
    photoUrl: null,
    membershipStatus: 'ACTIVE',
  },
  roles: ['MEMBER', 'SUPER_ADMIN'],
  permissions: [],
  scopes: [],
};

async function renderLayout() {
  render(
    await DashboardLayout({
      children: <p>Page content</p>,
    } as LayoutProps<'/dashboard'>),
  );
}

describe('dashboard layout', () => {
  it('renders the sidebar, the drawer trigger and the page for an admin', async () => {
    getDashboardAccessMock.mockResolvedValue({ status: 'granted', session });
    await renderLayout();

    expect(
      screen.getByRole('navigation', { name: 'Dashboard' }),
    ).toContainElement(screen.getByRole('link', { name: 'Overview' }));
    expect(
      screen.getByRole('button', { name: 'Dashboard menu' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Page content')).toBeInTheDocument();
  });

  it('explains in plain words when the API cannot be reached, and renders no page', async () => {
    getDashboardAccessMock.mockResolvedValue({ status: 'unavailable' });
    await renderLayout();

    expect(
      screen.getByRole('heading', { name: 'The dashboard couldn’t load' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The server didn’t answer. Reload the page to try again.',
    );
    expect(screen.queryByText('Page content')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('lets the guard end the render (redirect or 403) before anything shows', async () => {
    getDashboardAccessMock.mockRejectedValue(new Error('forbidden'));
    await expect(renderLayout()).rejects.toThrow('forbidden');
  });
});

describe('Overview page', () => {
  it('greets the admin and shows its empty state (ADM-02)', async () => {
    getDashboardAccessMock.mockResolvedValue({ status: 'granted', session });
    render(await DashboardOverviewPage());

    expect(
      screen.getByRole('heading', { level: 1, name: 'Overview' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Signed in as Jane.')).toBeInTheDocument();
    expect(
      screen.getByText('There’s nothing to show here yet.'),
    ).toBeInTheDocument();
  });

  it('shows Recent activity instead to an admin with audit.read (ADM-02, Phase 07)', async () => {
    getDashboardAccessMock.mockResolvedValue({
      status: 'granted',
      session: { ...session, permissions: ['audit.read'] },
    });
    render(await DashboardOverviewPage());

    expect(screen.getByTestId('recent-activity')).toBeInTheDocument();
    expect(
      screen.queryByText('There’s nothing to show here yet.'),
    ).not.toBeInTheDocument();
  });

  it('falls back to the full name without a preferred name', async () => {
    getDashboardAccessMock.mockResolvedValue({
      status: 'granted',
      session: {
        ...session,
        member: { ...session.member, preferredName: null },
      },
    });
    render(await DashboardOverviewPage());

    expect(screen.getByText('Signed in as Jane Q. Doe.')).toBeInTheDocument();
  });

  it('checks access itself and renders nothing when the API is unavailable', async () => {
    getDashboardAccessMock.mockResolvedValue({ status: 'unavailable' });
    expect(await DashboardOverviewPage()).toBeNull();
    expect(getDashboardAccessMock).toHaveBeenCalled();
  });
});

describe('dashboard loading state', () => {
  it('announces loading and shows skeletons, not a spinner', () => {
    const { container } = render(<DashboardLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(
      container.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThan(0);
  });
});
