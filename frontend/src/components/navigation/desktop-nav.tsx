'use client';

import { usePathname } from 'next/navigation';
import type { NavItem } from '@/features/settings/types';
import { NavDropdown } from './nav-dropdown';
import { NavLink } from './nav-link';
import { isActiveUrl } from './nav-links';

// In the colour of the bar, which changes with what is under it. The current page is the bright,
// heavier one (ADR 0044); a thin line grows under the one that is pointed at.
const TOP_LEVEL =
  'relative inline-flex min-h-11 items-center rounded-sm px-sm py-xs type-body text-current opacity-80 transition-opacity duration-fast after:absolute after:inset-x-sm after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-[scale] after:duration-base after:ease-out hover:opacity-100 hover:after:scale-x-100 focus-visible:opacity-100 aria-expanded:opacity-100 aria-[current=page]:font-semibold aria-[current=page]:opacity-100';

/** The header's link bar from `navigation_items` (prd.md §4.1). Hidden below `lg`. */
export function DesktopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  if (items.length === 0) return null;

  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-xs">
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
