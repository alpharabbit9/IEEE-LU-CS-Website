import { Badge } from '@/components/ui/badge';
import type { EventStatus } from '../types';

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  UPCOMING: 'Upcoming',
  ONGOING: 'Happening now',
  COMPLETED: 'Completed',
};

const VARIANTS = {
  UPCOMING: 'accent',
  ONGOING: 'success',
  COMPLETED: 'neutral',
} as const;

/** design.md §2.4: brand, success and neutral. */
export function EventStatusBadge({ status }: { status: EventStatus }) {
  return (
    <Badge variant={VARIANTS[status]}>
      {status === 'ONGOING' && (
        <span aria-hidden className="relative flex size-2">
          <span className="animate-live absolute inset-0 rounded-pill bg-success-500" />
          <span className="relative size-2 rounded-pill bg-success-500" />
        </span>
      )}
      {EVENT_STATUS_LABELS[status]}
    </Badge>
  );
}
