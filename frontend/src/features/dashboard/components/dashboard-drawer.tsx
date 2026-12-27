'use client';

import { Menu } from 'lucide-react';
import { useEffect } from 'react';
import { buttonClassName } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useUiStore } from '@/stores/ui.store';
import { DashboardNav } from './dashboard-nav';

/** design.md §4 desktop breakpoint, where the sidebar replaces the drawer. */
const DESKTOP_QUERY = '(min-width: 64rem)';

/**
 * Below the desktop breakpoint the sidebar lives in a left drawer opened by "Dashboard menu".
 * The open state is `ui.store`'s, the store's only job so far (plan.md Phase 05).
 */
export function DashboardDrawer({
  permissions,
  sections,
}: {
  permissions: readonly string[];
  sections?: readonly string[] | null;
}) {
  const open = useUiStore((state) => state.sidebarOpen);
  const setOpen = useUiStore((state) => state.setSidebarOpen);

  // Widening the window past the breakpoint hides the trigger; a drawer left open would keep
  // the page inert behind it, so it closes.
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    closeOnDesktop();
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [open, setOpen]);

  return (
    <Sheet open={open} onOpenChange={(next) => setOpen(next)}>
      <SheetTrigger
        className={buttonClassName('secondary', 'self-start lg:hidden')}
      >
        <Menu aria-hidden strokeWidth={1.5} className="size-5" />
        Dashboard menu
      </SheetTrigger>
      <SheetContent closeLabel="Close dashboard menu">
        {/* Room on the right for the close button. */}
        <SheetTitle className="py-sm pl-md">Dashboard</SheetTitle>
        <nav aria-label="Dashboard">
          <DashboardNav
            permissions={permissions}
            sections={sections}
            onNavigate={() => setOpen(false)}
          />
        </nav>
      </SheetContent>
    </Sheet>
  );
}
