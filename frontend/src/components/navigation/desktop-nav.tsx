'use client';

import { usePathname } from 'next/navigation';
import type { NavItem } from '@/features/settings/types';
import { NavDropdown } from './nav-dropdown';
import { NavLink } from './nav-link';
import { isActiveUrl } from './nav-links';

// On the near-black bar: inverse text, the current page underlined in primary-500 (design.md §9).
const TOP_LEVEL =
  'inline-flex min-h-11 items-center rounded-sm px-sm py-xs type-body font-medium text-inverse transition-colors duration-fast hover:text-primary-500 aria-[current=page]:underline aria-[current=page]:decoration-primary-500 aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8';

/** The header's link bar from `navigation_items` (prd.md §4.1). Hidden below `lg`. */
export function DesktopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  if (items.length === 0) return null;

  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-sm">
        {items.map((item) =>
          item.children.length > 0 ? (
            <NavDropdown
              key={item.id}
              item={item}
              pathname={pathname}
              triggerClassName={TOP_LEVEL}
            />
          ) : (
            item.url !== null && (
              <li key={item.id}>
                <NavLink
                  url={item.url}
                  active={isActiveUrl(item.url, pathname)}
                  className={TOP_LEVEL}
                >
                  {item.label}
                </NavLink>
              </li>
            )
          ),
        )}
      </ul>
    </nav>
  );
}
