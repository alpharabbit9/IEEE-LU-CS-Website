import { CircleAlert, CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Semantic tint background with its -500 text, which clears 4.5:1 in both modes (design.md §10). */
const VARIANTS = {
  error: {
    className: 'border-danger-500 bg-danger-50 text-danger-500',
    Icon: CircleAlert,
  },
  success: {
    className: 'border-success-500 bg-success-50 text-success-500',
    Icon: CircleCheck,
  },
} as const;

export interface AlertProps {
  variant: keyof typeof VARIANTS;
  children: ReactNode;
  className?: string;
}

/**
 * Errors are announced at once (`role="alert"`, assertive); confirmations politely
 * (`role="status"`). Render it only when there is something to say, so the announcement fires.
 */
export function Alert({ variant, children, className }: AlertProps) {
  const { className: tone, Icon } = VARIANTS[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-sm rounded-sm border px-md py-sm type-small text-pretty',
        tone,
        className,
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
