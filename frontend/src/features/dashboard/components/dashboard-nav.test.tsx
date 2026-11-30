import { render, screen } from '@testing-library/react';
import { FileText, LayoutDashboard } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { DashboardNav } from './dashboard-nav';

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }));
// A config with a permission-keyed item, as later phases will append.
jest.mock('../nav', () => ({
  ...jest.requireActual('../nav'),
  DASHBOARD_NAV: [
    {
      href: '/dashboard',
      label: 'Overview',
      icon: LayoutDashboard,
      permission: null,
    },
    {
      href: '/dashboard/audit',
      label: 'Audit log',
      icon: FileText,
      permission: 'audit.read',
    },
  ],
}));
const usePathnameMock = jest.mocked(usePathname);

const linkNames = () =>
  screen.getAllByRole('link').map((link) => link.textContent);

describe('DashboardNav', () => {
  beforeEach(() => usePathnameMock.mockReturnValue('/dashboard'));

  it('renders only the items the admin is permitted to see (ADM-04)', () => {
    render(<DashboardNav permissions={[]} />);
    expect(linkNames()).toEqual(['Overview']);
  });

  it('adds an item once its permission is held', () => {
    render(<DashboardNav permissions={['audit.read']} />);
    expect(linkNames()).toEqual(['Overview', 'Audit log']);
    expect(screen.getByRole('link', { name: 'Audit log' })).toHaveAttribute(
      'href',
      '/dashboard/audit',
    );
  });

  it('marks the current page with aria-current', () => {
    usePathnameMock.mockReturnValue('/dashboard/audit');
    render(<DashboardNav permissions={['audit.read']} />);

    expect(screen.getByRole('link', { name: 'Audit log' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute(
      'aria-current',
    );
  });
});
