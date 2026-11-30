import {
  History,
  LayoutDashboard,
  ListTree,
  type LucideIcon,
  Settings,
  UserCog,
} from 'lucide-react';
import { ADMIN_MANAGE_PERMISSION } from '@/features/admin-accounts/permissions';
import { AUDIT_READ_PERMISSION } from '@/features/audit/permissions';
import { SETTINGS_MANAGE_PERMISSION } from '@/features/settings/permissions';

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** The permission code the item's page needs; `null` for every admin who reaches the shell. */
  permission: string | null;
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
    href: '/dashboard/settings/navigation',
    label: 'Menus',
    icon: ListTree,
    permission: SETTINGS_MANAGE_PERMISSION,
  },
];

/** Shapes the UI only: the API authorises every request on its own. */
export function visibleNavItems(
  items: readonly DashboardNavItem[],
  permissions: readonly string[],
): DashboardNavItem[] {
  return items.filter(
    (item) => item.permission === null || permissions.includes(item.permission),
  );
}

/** Overview is current only on `/dashboard` itself; a section stays current on its sub-pages. */
export function isCurrentNavItem(href: string, pathname: string): boolean {
  if (href === '/dashboard') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
