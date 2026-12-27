import {
  Award,
  CalendarDays,
  ChartNoAxesColumn,
  FileCheck2,
  FileText,
  Handshake,
  HeartHandshake,
  Images,
  ClipboardList,
  Network,
  History,
  House,
  Mail,
  LayoutDashboard,
  ListTree,
  type LucideIcon,
  Milestone,
  Settings,
  UserCog,
  Users,
} from 'lucide-react';
import { ADMIN_MANAGE_PERMISSION } from '@/features/admin-accounts/permissions';
import { AUDIT_READ_PERMISSION } from '@/features/audit/permissions';
import { APPLICATION_READ_PERMISSION } from '@/features/applications/permissions';
import { CERTIFICATE_ISSUE_PERMISSION } from '@/features/certificates/permissions';
import { CONTACT_MANAGE_PERMISSION } from '@/features/contact/permissions';
import { EVENT_READ_PERMISSION } from '@/features/events/permissions';
import { GALLERY_MANAGE_PERMISSION } from '@/features/gallery/permissions';
import { HISTORY_MANAGE_PERMISSION } from '@/features/history/permissions';
import { MEMBER_READ_PERMISSION } from '@/features/members/permissions';
import { PARTNER_MANAGE_PERMISSION } from '@/features/partners/permissions';
import { POSITION_MANAGE_PERMISSION } from '@/features/organization/permissions';
import {
  SUBMISSION_REVIEW_PERMISSION,
  SUBMISSION_SECTIONS,
} from '@/features/submissions/permissions';
import { SETTINGS_MANAGE_PERMISSION } from '@/features/settings/permissions';

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** The permission code the item's page needs; `null` for every admin who reaches the shell. */
  permission: string | null;
  /** The content sections it belongs to; a Department Admin needs one of them (ROLE-02). */
  sections?: readonly string[];
}

/**
 * The dashboard sidebar (ADM-04, ADR 0007 §6). Each later phase appends its item, with the
 * permission its page needs, in the same change that seeds that permission (RD-10, RD-11).
 */
export const DASHBOARD_NAV: readonly DashboardNavItem[] = [
  {
    href: '/dashboard',
    label: 'Overview',
    icon: LayoutDashboard,
    permission: null,
  },
  {
    href: '/dashboard/events',
    label: 'Events',
    icon: CalendarDays,
    permission: EVENT_READ_PERMISSION,
    sections: ['EVENTS'],
  },
  {
    href: '/dashboard/gallery',
    label: 'Gallery',
    icon: Images,
    permission: GALLERY_MANAGE_PERMISSION,
    sections: ['GALLERY'],
  },
  {
    href: '/dashboard/history',
    label: 'History',
    icon: Milestone,
    permission: HISTORY_MANAGE_PERMISSION,
    sections: ['HISTORY'],
  },
  {
    href: '/dashboard/members',
    label: 'Members',
    icon: Users,
    permission: MEMBER_READ_PERMISSION,
  },
  {
    href: '/dashboard/committee',
    label: 'Executive Committee',
    icon: Network,
    permission: POSITION_MANAGE_PERMISSION,
  },
  {
    href: '/dashboard/sponsors',
    label: 'Sponsors',
    icon: HeartHandshake,
    permission: PARTNER_MANAGE_PERMISSION,
    sections: ['SPONSORS'],
  },
  {
    href: '/dashboard/collaborations',
    label: 'Collaborations',
    icon: Handshake,
    permission: PARTNER_MANAGE_PERMISSION,
    sections: ['COLLABORATIONS'],
  },
  {
    href: '/dashboard/submissions',
    label: 'Submissions',
    icon: FileCheck2,
    permission: SUBMISSION_REVIEW_PERMISSION,
    sections: SUBMISSION_SECTIONS,
  },
  {
    href: '/dashboard/certificates',
    label: 'Certificates',
    icon: Award,
    permission: CERTIFICATE_ISSUE_PERMISSION,
  },
  {
    href: '/dashboard/applications',
    label: 'Applications',
    icon: ClipboardList,
    permission: APPLICATION_READ_PERMISSION,
  },
  {
    href: '/dashboard/contact-messages',
    label: 'Contact messages',
    icon: Mail,
    permission: CONTACT_MANAGE_PERMISSION,
  },
  {
    href: '/dashboard/audit',
    label: 'Activity log',
    icon: History,
    permission: AUDIT_READ_PERMISSION,
  },
  {
    href: '/dashboard/settings/admins',
    label: 'Admin accounts',
    icon: UserCog,
    permission: ADMIN_MANAGE_PERMISSION,
  },
  {
    href: '/dashboard/settings/general',
    label: 'Site details',
    icon: Settings,
    permission: SETTINGS_MANAGE_PERMISSION,
  },
  {
    href: '/dashboard/settings/home',
    label: 'Home page',
    icon: House,
    permission: SETTINGS_MANAGE_PERMISSION,
  },
  {
    href: '/dashboard/settings/about',
    label: 'About page',
    icon: FileText,
    permission: SETTINGS_MANAGE_PERMISSION,
  },
  {
    href: '/dashboard/settings/statistics',
    label: 'Impact numbers',
    icon: ChartNoAxesColumn,
    permission: SETTINGS_MANAGE_PERMISSION,
  },
  {
    href: '/dashboard/settings/navigation',
    label: 'Menus',
    icon: ListTree,
    permission: SETTINGS_MANAGE_PERMISSION,
  },
];

/**
 * `sections` is null for admins of the whole chapter. Shapes the UI only: the API authorises every request on
 * its own.
 */
export function visibleNavItems(
  items: readonly DashboardNavItem[],
  permissions: readonly string[],
  sections: readonly string[] | null = null,
): DashboardNavItem[] {
  return items.filter(
    ({ permission, sections: needed }) =>
      (permission === null || permissions.includes(permission)) &&
      (!needed ||
        sections === null ||
        needed.some((one) => sections.includes(one))),
  );
}

/** Overview is current only on `/dashboard` itself; a section stays current on its sub-pages. */
export function isCurrentNavItem(href: string, pathname: string): boolean {
  if (href === '/dashboard') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
