'use client';

import { ChevronDown } from 'lucide-react';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import type { NavItem } from '@/features/settings/types';
import { cn } from '@/lib/utils';
import { NavLink } from './nav-link';
import { isActiveUrl } from './nav-links';

const ITEM =
  'block rounded-sm px-md py-sm type-body text-primary hover:bg-primary-50 hover:text-on-primary focus-visible:bg-primary-50 focus-visible:text-on-primary aria-[current=page]:underline aria-[current=page]:decoration-primary-500 aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-4';

interface NavDropdownProps {
  item: NavItem;
  pathname: string;
  triggerClassName: string;
}

/**
 * A top-level item with children, such as **More ▾** (prd.md §4.1). A disclosure of links rather
 * than an ARIA menu, as navigation should be. Keyboard: Enter, Space or ArrowDown opens it and
 * ArrowDown focuses the first link; arrows, Home and End move; Escape closes and returns focus to
 * the button; leaving it with Tab or a click outside closes it.
 */
export function NavDropdown({
  item,
  pathname,
  triggerClassName,
}: NavDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLLIElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const focusFirst = useRef(false);
  const listId = useId();

  const links = () =>
    Array.from(listRef.current?.querySelectorAll<HTMLElement>('a') ?? []);

  const entries: NavItem[] = item.url
    ? [{ ...item, children: [] }, ...item.children]
    : item.children;
  const containsCurrent = entries.some(
    (entry) => entry.url !== null && isActiveUrl(entry.url, pathname),
  );

  useEffect(() => {
    if (!open) return;
    if (focusFirst.current) links()[0]?.focus();
    focusFirst.current = false;
    const closeOnOutside = (event: Event) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('focusin', closeOnOutside);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('focusin', closeOnOutside);
    };
  }, [open]);

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (open) links()[0]?.focus();
      else {
        focusFirst.current = true;
        setOpen(true);
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      close(true);
    }
  };

  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const all = links();
    const current = all.indexOf(document.activeElement as HTMLElement);
    const move = (index: number) => {
      event.preventDefault();
      all[index]?.focus();
    };
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        close(true);
        break;
      case 'ArrowDown':
        move((current + 1) % all.length);
        break;
      case 'ArrowUp':
        move((current - 1 + all.length) % all.length);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(all.length - 1);
        break;
    }
  };

  return (
    <li ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          triggerClassName,
          'inline-flex items-center gap-xs',
          containsCurrent &&
            'underline decoration-primary-500 decoration-2 underline-offset-8',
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
        ref={listRef}
        id={listId}
        hidden={!open}
        onKeyDown={onListKeyDown}
        className="absolute right-0 z-30 mt-sm w-60 rounded-md border border-border bg-surface-card p-xs shadow-md"
      >
        {entries.map((entry) => (
          <li key={entry.id}>
            <NavLink
              url={entry.url ?? '/'}
              active={entry.url !== null && isActiveUrl(entry.url, pathname)}
              className={ITEM}
              onNavigate={() => setOpen(false)}
            >
              {entry.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </li>
  );
}
