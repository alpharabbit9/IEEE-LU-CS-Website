import { FileText, Inbox, LayoutDashboard } from 'lucide-react';
import {
  DASHBOARD_NAV,
  type DashboardNavItem,
  isCurrentNavItem,
  visibleNavItems,
} from './nav';

// Items a later phase might add; only the filtering is under test.
const ITEMS: DashboardNavItem[] = [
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
  {
    href: '/dashboard/applications',
    label: 'Applications',
    icon: Inbox,
    permission: 'application.read',
  },
];

const labels = (items: DashboardNavItem[]) => items.map((item) => item.label);

describe('visibleNavItems (ADM-04)', () => {
  it('shows an item without a permission to every admin', () => {
    expect(labels(visibleNavItems(ITEMS, []))).toEqual(['Overview']);
  });

  it('shows only the items whose permission the admin holds', () => {
    expect(labels(visibleNavItems(ITEMS, ['audit.read']))).toEqual([
      'Overview',
      'Audit log',
    ]);
  });

  it('keeps the configured order', () => {
    expect(
      labels(visibleNavItems(ITEMS, ['application.read', 'audit.read'])),
    ).toEqual(['Overview', 'Audit log', 'Applications']);
  });

  it('shows a Department Admin only their own sections (ROLE-02)', () => {
    const shown = (sections: string[] | null) =>
      labels(visibleNavItems(DASHBOARD_NAV, ['partner.manage'], sections));
    expect(shown(['SPONSORS'])).toEqual(['Overview', 'Sponsors']);
    expect(shown([])).toEqual(['Overview']);
    expect(shown(null)).toEqual(['Overview', 'Sponsors', 'Collaborations']);
  });

  it('ignores permissions no item needs', () => {
    expect(labels(visibleNavItems(ITEMS, ['event.publish']))).toEqual([
      'Overview',
    ]);
  });
});

describe('DASHBOARD_NAV', () => {
  it('lists every built page with the permission it needs', () => {
    expect(
      DASHBOARD_NAV.map(({ href, label, permission }) => ({
        href,
        label,
        permission,
      })),
    ).toEqual([
      { href: '/dashboard', label: 'Overview', permission: null },
      {
        href: '/dashboard/events',
        label: 'Events',
        permission: 'event.read',
      },
      {
        href: '/dashboard/gallery',
        label: 'Gallery',
        permission: 'gallery.manage',
      },
      {
        href: '/dashboard/history',
        label: 'History',
        permission: 'history.manage',
      },
      {
        href: '/dashboard/members',
        label: 'Members',
        permission: 'member.read',
      },
      {
        href: '/dashboard/committee',
        label: 'Executive Committee',
        permission: 'position.manage',
      },
      {
        href: '/dashboard/sponsors',
        label: 'Sponsors',
        permission: 'partner.manage',
      },
      {
        href: '/dashboard/collaborations',
        label: 'Collaborations',
        permission: 'partner.manage',
      },
      {
        href: '/dashboard/submissions',
        label: 'Submissions',
        permission: 'submission.review',
      },
      {
        href: '/dashboard/certificates',
        label: 'Certificates',
        permission: 'certificate.issue',
      },
      {
        href: '/dashboard/applications',
        label: 'Applications',
        permission: 'application.read',
      },
      {
        href: '/dashboard/contact-messages',
        label: 'Contact messages',
        permission: 'contact.manage',
      },
      {
        href: '/dashboard/audit',
        label: 'Activity log',
        permission: 'audit.read',
      },
      {
        href: '/dashboard/settings/admins',
        label: 'Admin accounts',
        permission: 'admin.manage',
      },
      {
        href: '/dashboard/settings/general',
        label: 'Site details',
        permission: 'settings.manage',
      },
      {
        href: '/dashboard/settings/home',
        label: 'Home page',
        permission: 'settings.manage',
      },
      {
        href: '/dashboard/settings/about',
        label: 'About page',
        permission: 'settings.manage',
      },
      {
        href: '/dashboard/settings/statistics',
        label: 'Impact numbers',
        permission: 'settings.manage',
      },
      {
        href: '/dashboard/settings/navigation',
        label: 'Menus',
        permission: 'settings.manage',
      },
    ]);
  });

  it('shows each item only with its permission', () => {
    expect(labels(visibleNavItems(DASHBOARD_NAV, []))).toEqual(['Overview']);
    expect(labels(visibleNavItems(DASHBOARD_NAV, ['audit.read']))).toEqual([
      'Overview',
      'Activity log',
    ]);
    expect(
      labels(visibleNavItems(DASHBOARD_NAV, ['admin.manage', 'audit.read'])),
    ).toEqual(['Overview', 'Activity log', 'Admin accounts']);
  });
});

describe('isCurrentNavItem', () => {
  it.each([
    ['/dashboard', '/dashboard', true],
    ['/dashboard', '/dashboard/audit', false],
    ['/dashboard/audit', '/dashboard/audit', true],
    ['/dashboard/audit', '/dashboard/audit/123', true],
    ['/dashboard/audit', '/dashboard/auditors', false],
  ])('%s on %s → %s', (href, pathname, expected) => {
    expect(isCurrentNavItem(href, pathname)).toBe(expected);
  });
});
