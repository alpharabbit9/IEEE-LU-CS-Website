import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { CARD } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { IconTile } from './icon-tile';

/** What a list says when there is nothing in it (design.md §9): an icon and one line of copy. */
export function EmptyList({
  icon: Icon,
  children,
  action,
  isInset = false,
}: {
  icon: LucideIcon;
  children: ReactNode;
  /** The way out, such as "Show all events". */
  action?: ReactNode;
  /** Inside a panel that already is a card. */
  isInset?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-md px-lg text-center',
        isInset ? 'py-lg' : [CARD, 'py-3xl'],
      )}
    >
      <IconTile tone="neutral" className="rounded-pill">
        <Icon strokeWidth={1.5} />
      </IconTile>
      <p className="max-w-[52ch] type-body text-balance text-muted">
        {children}
      </p>
      {action}
    </div>
  );
}
