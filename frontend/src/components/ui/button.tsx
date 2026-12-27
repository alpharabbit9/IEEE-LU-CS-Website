import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * design.md §9 Button: primary (orange fill, ink label, never white: §10), secondary (outline),
 * ghost, and destructive. Destructive is a `danger-500` outline and label on the card surface,
 * the pair §10 measures at 4.5:1 in both modes; a solid danger fill has no label colour that
 * clears 4.5:1 in both modes.
 */
const VARIANTS = {
  primary:
    'bg-primary-500 text-on-primary hover:bg-primary-600 active:bg-primary-700',
  secondary:
    'border-border-strong bg-surface-card text-primary hover:bg-primary-50 hover:text-on-primary active:bg-primary-50 active:text-on-primary',
  ghost:
    'text-secondary hover:bg-primary-50 hover:text-on-primary active:bg-primary-50 active:text-on-primary',
  destructive:
    'border-danger-500 bg-surface-card text-danger-500 hover:bg-danger-50 active:bg-danger-50',
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

/** 44px high by default, the same as a form field. `sm` is for table rows, `icon` for a lone icon. */
const SIZES = {
  md: 'min-h-11 px-md py-sm type-body font-medium',
  sm: 'min-h-9 px-sm py-xs type-small font-medium',
  icon: 'size-11 shrink-0 p-0',
} as const;

export type ButtonSize = keyof typeof SIZES;

/** A ghost button on a near-black surface, where the usual tint and ink would not fit. */
export const GHOST_ON_INVERSE =
  'text-inverse hover:bg-transparent hover:text-primary-500 active:bg-transparent active:text-primary-500';

/** For links that look like buttons (`<Link className={buttonClassName('primary')}>`). */
export function buttonClassName(
  variant: ButtonVariant = 'primary',
  className?: string,
  size: ButtonSize = 'md',
): string {
  return cn(
    // The border is always there, so every variant has the same size side by side.
    'inline-flex items-center justify-center gap-sm rounded-sm border border-transparent text-center',
    'transition-[background-color,border-color,color,scale] duration-fast ease-out motion-safe:not-disabled:active:scale-96',
    'disabled:cursor-not-allowed disabled:opacity-40 aria-busy:cursor-progress',
    SIZES[size],
    VARIANTS[variant],
    className,
  );
}

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Disables the button and marks it busy; the caller swaps the label ("Signing in…"). */
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClassName(variant, className, size)}
      {...props}
    />
  );
}
