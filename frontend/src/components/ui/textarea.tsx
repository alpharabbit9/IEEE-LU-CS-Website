import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** shadcn Textarea, styled as a design.md §9 form field (same outline and error state as Input). */
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full rounded-sm border border-border-strong bg-surface-card px-md py-sm type-body text-primary placeholder:text-muted',
        'disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-danger-500',
        className,
      )}
      {...props}
    />
  );
}
