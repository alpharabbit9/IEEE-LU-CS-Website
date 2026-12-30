import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';

/**
 * A button that opens a list of links. A disclosure rather than an ARIA menu, as navigation should
 * be. Keyboard: Enter, Space or ArrowDown opens it and ArrowDown focuses the first link; arrows, Home
 * and End move; Escape closes and returns focus to the button; leaving it with Tab or a click outside
 * closes it.
 */
export function useLinkMenu<Container extends HTMLElement>() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<Container>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const focusFirst = useRef(false);
  const listId = useId();

  const links = () =>
    Array.from(listRef.current?.querySelectorAll<HTMLElement>('a') ?? []);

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

  return {
    open,
    close,
    containerRef,
    triggerProps: {
      ref: triggerRef,
      'aria-expanded': open,
      'aria-controls': listId,
      onClick: () => setOpen((value) => !value),
      onKeyDown: onTriggerKeyDown,
    },
    listProps: {
      ref: listRef,
      id: listId,
      hidden: !open,
      onKeyDown: onListKeyDown,
    },
  };
}
