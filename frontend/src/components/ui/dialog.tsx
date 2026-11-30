'use client';

import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * shadcn Dialog and AlertDialog (base-nova) on Base UI, restyled to the tokens (ADR 0007 §1):
 * `surface-card`, `radius-lg`, `shadow-lg` (design.md §5). Base UI traps focus, closes on Escape,
 * locks page scroll and returns focus to the trigger. An AlertDialog does not close on a backdrop
 * press, so a destructive choice is never made by accident. Under prefers-reduced-motion,
 * base.css collapses the fade and scale to an instant change (design.md §8).
 */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const AlertDialogClose = AlertDialogPrimitive.Close;

const BACKDROP =
  'fixed inset-0 z-40 bg-surface-inverse/60 transition-opacity duration-base ease-out data-ending-style:opacity-0 data-starting-style:opacity-0';

const POPUP = cn(
  'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-md overflow-y-auto',
  'rounded-lg bg-surface-card p-lg text-primary shadow-lg',
  'transition-[scale,opacity] duration-base ease-out',
  'data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0',
);

// Numeric widths on purpose: `max-w-lg` would resolve to the `lg` spacing token (24px, theme.css).
const DIALOG_WIDTH = 'sm:max-w-128';
const ALERT_DIALOG_WIDTH = 'sm:max-w-112';

interface ContentProps {
  children: ReactNode;
  className?: string;
}

export function DialogContent({
  children,
  className,
  closeLabel = 'Close',
}: ContentProps & { closeLabel?: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className={BACKDROP} />
      <DialogPrimitive.Popup className={cn(POPUP, DIALOG_WIDTH, className)}>
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="absolute top-md right-md inline-flex size-10 items-center justify-center rounded-sm text-secondary transition-colors duration-fast hover:bg-page hover:text-primary"
        >
          <X aria-hidden strokeWidth={1.5} className="size-5" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

export function AlertDialogContent({ children, className }: ContentProps) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop className={BACKDROP} />
      <AlertDialogPrimitive.Popup
        className={cn(POPUP, ALERT_DIALOG_WIDTH, className)}
      >
        {children}
      </AlertDialogPrimitive.Popup>
    </AlertDialogPrimitive.Portal>
  );
}

const TITLE = 'type-h3 pr-2xl text-primary';
const DESCRIPTION = 'type-body text-secondary';

export function DialogTitle({ children }: { children: ReactNode }) {
  return (
    <DialogPrimitive.Title className={TITLE}>{children}</DialogPrimitive.Title>
  );
}

export function DialogDescription({ children }: { children: ReactNode }) {
  return (
    <DialogPrimitive.Description className={DESCRIPTION}>
      {children}
    </DialogPrimitive.Description>
  );
}

export function AlertDialogTitle({ children }: { children: ReactNode }) {
  return (
    <AlertDialogPrimitive.Title className={TITLE}>
      {children}
    </AlertDialogPrimitive.Title>
  );
}

export function AlertDialogDescription({ children }: { children: ReactNode }) {
  return (
    <AlertDialogPrimitive.Description className={DESCRIPTION}>
      {children}
    </AlertDialogPrimitive.Description>
  );
}

/** The button row at the foot of a dialog; stacks on narrow screens. */
export function DialogFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-sm sm:flex-row sm:justify-end">
      {children}
    </div>
  );
}
