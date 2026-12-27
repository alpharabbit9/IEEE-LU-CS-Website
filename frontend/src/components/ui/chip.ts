import { cn } from '@/lib/utils';

/** A pill that leads somewhere: years, sessions, statuses, tags. Labels that do not are a `Badge`. */
export function chipClassName(isCurrent = false, className?: string): string {
  return cn(
    'inline-flex min-h-11 max-w-full items-center gap-sm rounded-pill border px-md type-small font-medium',
    'transition-[background-color,border-color,color,scale] duration-fast ease-out motion-safe:active:scale-96',
    isCurrent
      ? 'border-primary-500 bg-primary-500 text-on-primary'
      : 'border-border-strong bg-surface-card text-primary hover:border-primary-500 hover:bg-primary-50 hover:text-on-primary',
    className,
  );
}
