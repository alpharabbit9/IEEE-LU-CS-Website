import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const TONES = {
  brand: 'bg-primary-50 text-on-primary',
  strong: 'bg-primary-500 text-on-primary',
  success: 'bg-success-50 text-success-500',
  neutral: 'bg-page text-muted',
} as const;

/**
 * An icon on a tinted tile. design.md §6 caps an icon at 24px, so weight comes from the tile around
 * it, not from a larger drawing. Tiles hold a 20px icon (`sm`) or a 24px one (`md`).
 */
export function IconTile({
  children,
  size = 'md',
  tone = 'brand',
  className,
}: {
  children: ReactNode;
  size?: 'sm' | 'md';
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-sm',
        size === 'sm' ? 'size-10 [&>svg]:size-5' : 'size-12 [&>svg]:size-6',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
