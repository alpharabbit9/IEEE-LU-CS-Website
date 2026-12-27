import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** design.md §9 form field: card fill, `border-strong` outline (3:1), danger outline when invalid. */
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'min-h-11 w-full rounded-sm border border-border-strong bg-surface-card px-md py-sm type-body text-primary',
        'placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-40',
        'aria-invalid:border-danger-500',
        className,
      )}
      {...props}
    />
  );
}

/** For `<input type="file">`: the chooser button looks like the secondary button. */
export const FILE_INPUT =
  'w-full type-small text-secondary file:mr-md file:cursor-pointer file:rounded-sm file:border file:border-solid file:border-border-strong file:bg-surface-card file:px-md file:py-sm file:font-medium file:text-primary';
