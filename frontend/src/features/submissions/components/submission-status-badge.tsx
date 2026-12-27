import {
  Archive,
  CircleCheck,
  CircleX,
  Clock,
  type LucideIcon,
  PencilLine,
  SearchCheck,
  Undo2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { STATUS_LABELS, type SubmissionStatus } from '../types';

/** design.md §2.4: pending is `warning`, approved `success`, returned `danger`. */
const LOOKS = {
  DRAFT: ['neutral', PencilLine],
  SUBMITTED: ['warning', Clock],
  UNDER_REVIEW: ['warning', SearchCheck],
  APPROVED: ['success', CircleCheck],
  RETURNED: ['danger', Undo2],
  REJECTED: ['neutral', CircleX],
  ARCHIVED: ['neutral', Archive],
} as const satisfies Record<SubmissionStatus, readonly [string, LucideIcon]>;

export function SubmissionStatusBadge({
  status,
}: {
  status: SubmissionStatus;
}) {
  const [variant, Icon] = LOOKS[status];
  return (
    <Badge variant={variant}>
      <Icon aria-hidden strokeWidth={1.5} className="size-3.5" />
      {STATUS_LABELS[status]}
    </Badge>
  );
}
