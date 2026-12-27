import type { ComponentProps } from 'react';
import { CARD } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/**
 * design.md §9 Table (admin): `border`-separated rows and a `bg-page` header row that stays in view
 * while the table scrolls. The wrapper scrolls sideways on narrow screens rather than squeezing the
 * columns, and is focusable so keyboard users can scroll it too.
 */
export function Table({
  className,
  label,
  ...props
}: ComponentProps<'table'> & { label: string }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(CARD, 'max-h-[70vh] overflow-auto')}
    >
      <table
        className={cn('w-full border-collapse text-left type-small', className)}
        {...props}
      />
    </div>
  );
}

export function TableHead(props: ComponentProps<'thead'>) {
  return <thead className="sticky top-0 z-10 bg-page" {...props} />;
}

export function TableBody(props: ComponentProps<'tbody'>) {
  return <tbody {...props} />;
}

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      className={cn(
        'border-b border-border transition-colors duration-fast last:border-b-0 in-[tbody]:hover:bg-page',
        className,
      )}
      {...props}
    />
  );
}

export function TableHeaderCell({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      scope="col"
      className={cn(
        'border-b border-border px-md py-sm font-medium whitespace-nowrap text-secondary',
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td
      className={cn('px-md py-md align-middle text-primary', className)}
      {...props}
    />
  );
}
