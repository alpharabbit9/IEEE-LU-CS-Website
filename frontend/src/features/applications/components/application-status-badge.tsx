import { Badge } from '@/components/ui/badge';
import { type ApplicationStatus, STATUS_LABELS } from '../types';

const VARIANTS = {
  SUBMITTED: 'accent',
  UNDER_REVIEW: 'neutral',
  APPROVED: 'success',
  REJECTED: 'neutral',
} as const;

export function ApplicationStatusBadge({
  status,
}: {
  status: ApplicationStatus;
}) {
  return <Badge variant={VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>;
}
