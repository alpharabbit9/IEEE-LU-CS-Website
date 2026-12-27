'use client';

import { ChevronDown, UserRound } from 'lucide-react';
import Link from 'next/link';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { hasAdminRole } from '@/features/dashboard/roles';
import { cn } from '@/lib/utils';
import { signOut } from '../actions/sign-out';
import { useSession } from '../hooks/use-session';

const MENU_ITEM =
  'w-full rounded-sm px-md py-sm text-left type-body text-primary hover:bg-primary-50 hover:text-on-primary focus-visible:bg-primary-50 focus-visible:text-on-primary';

/**
 * `[Profile ▾]` for a signed-in visitor (plan.md Phase 04). Later phases add
 * their items when their pages ship (RD-11). Keyboard: Enter, Space or ArrowDown opens
 * and focuses the first item; arrows move; Escape closes and returns focus; Tab closes.
 */
export function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const triggerId = useId();
  const menuId = useId();
  const session = useSession();

  const items = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );

  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () =>
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [open]);

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const all = items();
    const current = all.indexOf(document.activeElement as HTMLElement);
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        break;
      case 'Tab':
        setOpen(false);
        break;
      case 'ArrowDown':
        event.preventDefault();
        all[(current + 1) % all.length]?.focus();
        break;
      case 'ArrowUp':
        event.preventDefault();
        all[(current - 1 + all.length) % all.length]?.focus();
        break;
      case 'Home':
        event.preventDefault();
        all[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        all[all.length - 1]?.focus();
        break;
    }
  };

  const member = session.data?.member;
  const name = member ? (member.preferredName ?? member.fullName) : null;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onTriggerKeyDown}
        className="inline-flex min-h-11 items-center gap-xs rounded-sm border border-border-strong px-sm py-sm type-body sm:px-md font-medium text-inverse transition-colors duration-fast hover:border-primary-500"
      >
        {/* Logo, bell, profile and menu share one row of a phone. */}
        <UserRound aria-hidden strokeWidth={1.5} className="size-6 sm:hidden" />
        <span className="max-sm:sr-only">Profile</span>
        <ChevronDown
          aria-hidden
          strokeWidth={1.5}
          className={cn(
            'size-4 transition-transform duration-base',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-sm w-64 rounded-md border border-border bg-surface-card p-xs text-primary shadow-md">
          <div className="px-md py-sm type-small text-muted">
            {session.isPending ? (
              <>
                <span className="sr-only">Loading your name</span>
                <span
                  aria-hidden
                  className="block h-4 w-40 animate-pulse rounded-sm bg-border"
                />
              </>
            ) : name ? (
              <>
                Signed in as{' '}
                <span className="font-medium text-primary">{name}</span>
              </>
            ) : (
              'Signed in'
            )}
          </div>
          <ul
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-labelledby={triggerId}
            onKeyDown={onMenuKeyDown}
          >
            <li role="none">
              <Link
                href="/me"
                role="menuitem"
                className={cn(MENU_ITEM, 'block')}
                onClick={() => setOpen(false)}
              >
                My Profile
              </Link>
            </li>
            <li role="none">
              <Link
                href="/me/submissions"
                role="menuitem"
                className={cn(MENU_ITEM, 'block')}
                onClick={() => setOpen(false)}
              >
                My Submissions
              </Link>
            </li>
            <li role="none">
              <Link
                href="/me/certificates"
                role="menuitem"
                className={cn(MENU_ITEM, 'block')}
                onClick={() => setOpen(false)}
              >
                My Certificates
              </Link>
            </li>
            {session.data && hasAdminRole(session.data.roles) && (
              <li role="none">
                <Link
                  href="/dashboard"
                  role="menuitem"
                  className={cn(MENU_ITEM, 'block')}
                  onClick={() => setOpen(false)}
                >
                  Dashboard
                </Link>
              </li>
            )}
            <li role="none">
              <form action={signOut}>
                <button type="submit" role="menuitem" className={MENU_ITEM}>
                  Log out
                </button>
              </form>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
