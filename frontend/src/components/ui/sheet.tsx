'use client';

import { Dialog as SheetPrimitive } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { buttonClassName } from './button';

/**
 * shadcn Sheet (base-nova) on Base UI's Dialog, restyled to the tokens (ADR 0007 §1). Base UI
 * traps focus, locks page scroll, closes on Escape or a backdrop press, and returns focus to the
 * trigger. Left and right sides exist; top and bottom arrive with their first use. Under
 * prefers-reduced-motion, base.css collapses the slide to an instant change
 * (design.md §8).
 */
export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;

export function SheetTitle({
  className,
  ...props
}: Omit<SheetPrimitive.Title.Props, 'className'> & { className?: string }) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn('pr-2xl type-h3 text-primary', className)}
      {...props}
    />
  );
}

interface SheetContentProps extends Omit<
  SheetPrimitive.Popup.Props,
  'className' | 'children'
> {
  className?: string;
  children: ReactNode;
  /** Accessible name of the close button. */
  closeLabel?: string;
  /**
   * Left: the dashboard drawer. Right: detail panels such as an audit entry (Phase 07). Full: the
   * public mobile menu, which covers the whole screen (prd.md §4.1, Phase 09).
   */
  side?: 'left' | 'right' | 'full';
}

const SIDES = {
  full: 'inset-x-0 w-full p-lg data-ending-style:opacity-0 data-starting-style:opacity-0 transition-opacity',
  left: 'left-0 w-72 p-md data-ending-style:-translate-x-full data-starting-style:-translate-x-full',
  right:
    'right-0 w-full max-w-120 p-lg data-ending-style:translate-x-full data-starting-style:translate-x-full',
} as const;

export function SheetContent({
  className,
  children,
  closeLabel = 'Close',
  side = 'left',
  ...props
}: SheetContentProps) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop
        data-slot="sheet-backdrop"
        className="fixed inset-0 z-40 bg-surface-inverse/60 transition-opacity duration-slow ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
      />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        className={cn(
          'fixed inset-y-0 z-50 flex h-full flex-col gap-lg overflow-y-auto',
          'bg-surface-card text-primary shadow-lg',
          'transition-transform duration-slow ease-out',
          SIDES[side],
          className,
        )}
        {...props}
      >
        {children}
        {/* Touch screen readers need a real control to leave a modal (Base UI Dialog docs). */}
        <SheetPrimitive.Close
          aria-label={closeLabel}
          className={buttonClassName(
            'ghost',
            'absolute top-md right-md',
            'icon',
          )}
        >
          <X aria-hidden strokeWidth={1.5} className="size-5" />
        </SheetPrimitive.Close>
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  );
}
