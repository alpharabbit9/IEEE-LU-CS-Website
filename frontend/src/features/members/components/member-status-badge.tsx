import { Badge } from '@/components/ui/badge';
import { STATUS_LABELS } from '../member-text';
import type { MemberStatus } from '../types';

const VARIANTS = {
  ACTIVE: 'success',
  ALUMNI: 'accent',
  INACTIVE: 'neutral',
  APPLICANT: 'neutral',
} as const;

export function MemberStatusBadge({ status }: { status: MemberStatus }) {
  return <Badge variant={VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>;
}
