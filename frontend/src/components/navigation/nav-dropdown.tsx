'use client';

import { ChevronDown } from 'lucide-react';
import type { NavItem } from '@/features/settings/types';
import { cn } from '@/lib/utils';
import { NavLink } from './nav-link';
import { isActiveUrl } from './nav-links';
import { useLinkMenu } from './use-link-menu';

const ITEM =
  'block rounded-sm px-md py-sm type-body text-primary hover:bg-primary-50 hover:text-on-primary focus-visible:bg-primary-50 focus-visible:text-on-primary aria-[current=page]:underline aria-[current=page]:decoration-primary-500 aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-4';

interface NavDropdownProps {
  item: NavItem;
  pathname: string;
  triggerClassName: string;
}

/**
 * A top-level item with children, such as **More ▾** (prd.md §4.1).
 */
export function NavDropdown({
  item,
  pathname,
  triggerClassName,
}: NavDropdownProps) {
  const { open, close, containerRef, triggerProps, listProps } =
    useLinkMenu<HTMLLIElement>();

  const entries: NavItem[] = item.url
    ? [{ ...item, children: [] }, ...item.children]
    : item.children;
  const containsCurrent = entries.some(
    (entry) => entry.url !== null && isActiveUrl(entry.url, pathname),
  );

  return (
    <li ref={containerRef} className="relative">
      <button
        type="button"
        {...triggerProps}
        className={cn(
          triggerClassName,
          'inline-flex items-center gap-xs',
          containsCurrent && 'font-semibold opacity-100',
        )}
      >
        {item.label}
        <ChevronDown
          aria-hidden
          strokeWidth={1.5}
          className={cn(
            'size-4 transition-transform duration-base',
            open && 'rotate-180',
          )}
        />
      </button>
      <ul
        {...listProps}
        className="absolute right-0 z-30 mt-sm w-60 rounded-md border border-border bg-surface-card p-xs shadow-md"
      >
        {entries.map((entry) => (
          <li key={entry.id}>
            <NavLink
              url={entry.url ?? '/'}
              active={entry.url !== null && isActiveUrl(entry.url, pathname)}
              className={ITEM}
              onNavigate={() => close(false)}
            >
              {entry.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </li>
  );
}
