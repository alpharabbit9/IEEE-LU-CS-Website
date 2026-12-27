import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * design.md §9 status badge: `radius-pill`, a tint background with its readable ink. `accent` is
 * the brand tint (`primary-50` with `text-on-primary`); `success` marks something live; `warning` something to watch; `danger` something to act on;
 * `neutral` is a quiet outline. The pairs are measured in design.md §10 / `contrast.test.ts`.
 */
const VARIANTS = {
  accent: 'bg-primary-50 text-on-primary',
  success: 'bg-success-50 text-success-500',
  warning: 'bg-warning-50 text-warning-500',
  danger: 'bg-danger-50 text-danger-500',
  neutral: 'border-border bg-page text-secondary',
} as const;

export function Badge({
  variant = 'neutral',
  children,
  className,
}: {
  variant?: keyof typeof VARIANTS;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-xs rounded-pill border border-transparent px-sm py-xs type-caption whitespace-nowrap',
        VARIANTS[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
