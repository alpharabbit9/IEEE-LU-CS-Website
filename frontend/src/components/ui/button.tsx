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
    'border border-border-strong bg-surface-card text-primary hover:bg-primary-50 active:bg-primary-50',
  ghost: 'text-secondary hover:bg-page hover:text-primary active:bg-page',
  destructive:
    'border border-danger-500 bg-surface-card text-danger-500 hover:bg-danger-50 active:bg-danger-50',
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

/** For links that look like buttons (`<Link className={buttonClassName('primary')}>`). */
export function buttonClassName(
  variant: ButtonVariant = 'primary',
  className?: string,
): string {
  return cn(
    'inline-flex items-center justify-center gap-sm rounded-sm px-md py-sm type-body font-medium',
    'transition-colors duration-fast ease-in-out',
    'disabled:cursor-not-allowed disabled:opacity-40 aria-busy:cursor-progress',
    VARIANTS[variant],
    className,
  );
}

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  /** Disables the button and marks it busy; the caller swaps the label ("Signing in…"). */
  loading?: boolean;
}

export function Button({
  variant = 'primary',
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
      className={buttonClassName(variant, className)}
      {...props}
    />
  );
}
