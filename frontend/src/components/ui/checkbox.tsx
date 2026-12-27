import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * A native checkbox with its label, tinted with the brand colour. Native, like NativeSelect, so
 * it works with forms, React Hook Form's `register` and assistive technology unchanged.
 */
export function Checkbox({
  label,
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { label: string }) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-sm rounded-sm py-xs type-body text-primary has-disabled:cursor-not-allowed has-disabled:opacity-40',
        className,
      )}
    >
      <input
        type="checkbox"
        className="mt-xs size-4 shrink-0 cursor-pointer accent-primary-500 disabled:cursor-not-allowed"
        {...props}
      />
      {label}
    </label>
  );
}
