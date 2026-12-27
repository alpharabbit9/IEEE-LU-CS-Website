import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * shadcn Native Select: the platform `<select>`, styled as a design.md §9 form field. Chosen over a
 * custom listbox for short option lists: keyboard, screen-reader and mobile pickers behave as each
 * platform expects, with nothing to re-implement (ADR 0008 §9).
 */
export function NativeSelect({
  className,
  ...props
}: ComponentProps<'select'>) {
  return (
    <div className={cn('relative', className)}>
      <select
        className={cn(
          'min-h-11 w-full appearance-none rounded-sm border border-border-strong bg-surface-card py-sm pr-2xl pl-md type-body text-primary',
          'disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-danger-500',
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden
        strokeWidth={1.5}
        className="pointer-events-none absolute top-1/2 right-md size-4 -translate-y-1/2 text-secondary"
      />
    </div>
  );
}
