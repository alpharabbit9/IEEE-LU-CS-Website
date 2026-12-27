'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { DASHBOARD_NAV, isCurrentNavItem, visibleNavItems } from '../nav';

interface DashboardNavProps {
  /** The signed-in admin's permission codes, from the layout's principal fetch. */
  permissions: readonly string[];
  /** Their content sections; null (the default) for admins of the whole chapter. */
  sections?: readonly string[] | null;
  /** Called after a link is chosen; the drawer closes itself with it. */
  onNavigate?: () => void;
}

/**
 * The dashboard's links, filtered by permission (ADM-04). The current page is marked with
 * `aria-current` and a `primary-50` tint (design.md §2.1). Its label uses `text-on-primary`,
 * the ink that stays dark on that tint in both colour modes.
 */
export function DashboardNav({
  permissions,
  sections = null,
  onNavigate,
}: DashboardNavProps) {
  const pathname = usePathname();
  const items = visibleNavItems(DASHBOARD_NAV, permissions, sections);

  return (
    <ul className="flex flex-col gap-xs">
      {items.map(({ href, label, icon: Icon }) => {
        const current = isCurrentNavItem(href, pathname);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? 'page' : undefined}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-sm rounded-sm px-md py-sm type-body transition-colors duration-fast',
                current
                  ? 'bg-primary-50 font-medium text-on-primary'
                  : 'text-secondary hover:bg-page hover:text-primary',
              )}
            >
              <Icon aria-hidden strokeWidth={1.5} className="size-5 shrink-0" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
