import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * Inline link. The text stays ink: brand orange is too light for text on light surfaces
 * (design.md §10), so orange appears only as the underline.
 */
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        'font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2',
        className,
      )}
      {...props}
    />
  );
}
