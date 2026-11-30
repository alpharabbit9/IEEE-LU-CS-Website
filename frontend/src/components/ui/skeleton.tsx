import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * shadcn Skeleton on the `border` token (design.md §9: loading is a skeleton, not a spinner).
 * Decorative: the caller announces the loading state with text for screen readers.
 */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn('animate-pulse rounded-sm bg-border', className)}
      {...props}
    />
  );
}
