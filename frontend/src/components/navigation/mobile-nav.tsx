'use client';

import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { buttonClassName, GHOST_ON_INVERSE } from '@/components/ui/button';
import type { NavItem } from '@/features/settings/types';
import { ThemeToggle } from '@/features/theme/components/theme-toggle';
import { cn } from '@/lib/utils';
import { NavLink } from './nav-link';
import { isActiveUrl } from './nav-links';

const LINK =
  'block rounded-sm px-md py-sm type-body-lg text-primary hover:bg-primary-50 hover:text-on-primary aria-[current=page]:underline aria-[current=page]:decoration-primary-500 aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-4';

/**
 * Below `lg`: a menu button opening a full-screen drawer with the same structure as the desktop
 * bar, groups shown as a heading over their links (prd.md §4.1, NFR-01). Base UI traps focus,
 * closes on Escape and returns focus to the button; following a link closes it too.
 */
export function MobileNav({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  if (items.length === 0) return null;

  const link = (item: NavItem, url: string) => (
    <NavLink
      url={url}
      active={isActiveUrl(url, pathname)}
      className={LINK}
      onNavigate={() => setOpen(false)}
    >
      {item.label}
    </NavLink>
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className={buttonClassName(
          'ghost',
          cn(GHOST_ON_INVERSE, 'lg:hidden'),
          'icon',
        )}
      >
        <Menu aria-hidden strokeWidth={1.5} className="size-6" />
      </SheetTrigger>
      <SheetContent side="full" closeLabel="Close menu">
        <SheetTitle>Menu</SheetTitle>
        <nav aria-label="Main" className="-mx-md">
          <ul className="flex flex-col gap-xs">
            {items.map((item) => (
              <li key={item.id}>
                {item.children.length === 0 ? (
                  item.url !== null && link(item, item.url)
                ) : (
                  <>
                    {item.url !== null ? (
                      link(item, item.url)
                    ) : (
                      <p className="px-md pt-md pb-xs type-small font-medium text-muted">
                        {item.label}
                      </p>
                    )}
                    <ul className="flex flex-col gap-xs pl-md">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          {child.url !== null && link(child, child.url)}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <ThemeToggle className="-mx-md self-start text-primary" withLabel />
      </SheetContent>
    </Sheet>
  );
}
