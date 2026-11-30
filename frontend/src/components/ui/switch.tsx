'use client';

import { Switch as SwitchPrimitive } from '@base-ui/react/switch';
import { cn } from '@/lib/utils';

interface SwitchProps {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  'aria-describedby'?: string;
  className?: string;
}

/**
 * shadcn Switch (base-nova) on Base UI, restyled to the tokens: `primary-500` track when on,
 * `border-strong` outline when off (design.md §9–10). Label it with a `<Label htmlFor={id}>`.
 */
export function Switch({ className, onCheckedChange, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      onCheckedChange={(checked) => onCheckedChange(checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-pill border border-border-strong bg-surface-card p-px',
        'transition-colors duration-fast data-checked:border-primary-500 data-checked:bg-primary-500',
        'disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-5 rounded-pill bg-border-strong shadow-sm transition-transform duration-fast data-checked:translate-x-5 data-checked:bg-surface-card" />
    </SwitchPrimitive.Root>
  );
}
