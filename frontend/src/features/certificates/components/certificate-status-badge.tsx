import { BadgeCheck, Ban } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function CertificateStatusBadge({ isRevoked }: { isRevoked: boolean }) {
  const Icon = isRevoked ? Ban : BadgeCheck;
  return (
    <Badge variant={isRevoked ? 'danger' : 'success'}>
      <Icon aria-hidden strokeWidth={1.5} className="size-4" />
      {isRevoked ? 'Revoked' : 'Valid'}
    </Badge>
  );
}
