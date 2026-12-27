import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { CertificatesView } from '@/features/certificates/components/admin/certificates-view';
import {
  CERTIFICATE_ISSUE_PERMISSION,
  CERTIFICATE_REVOKE_PERMISSION,
} from '@/features/certificates/permissions';
import { getDashboardAccess } from '@/features/dashboard/access';

export const metadata: Metadata = {
  title: 'Certificates',
};

/** CER-01, CER-07. The API checks the permission on every request. */
export default async function CertificatesPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  const { permissions } = access.session;
  if (!permissions.includes(CERTIFICATE_ISSUE_PERMISSION)) forbidden();
  return (
    <CertificatesView
      canRevoke={permissions.includes(CERTIFICATE_REVOKE_PERMISSION)}
    />
  );
}
