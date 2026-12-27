import { Badge } from '@/components/ui/badge';
import type { RegistrationStatus } from '../types';

/** design.md §2.4. */
const STATUSES = {
  COMING_SOON: ['accent', 'Registration opens soon'],
  OPEN: ['success', 'Registration open'],
  FULL: ['warning', 'All places taken'],
  CLOSED: ['neutral', 'Registration closed'],
} as const;

export function RegistrationStatusBadge({
  status,
}: {
  status: RegistrationStatus;
}) {
  const [variant, label] = STATUSES[status];
  return <Badge variant={variant}>{label}</Badge>;
}
