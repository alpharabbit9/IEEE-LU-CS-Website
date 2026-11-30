import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { AuditLogView } from '@/features/audit/components/audit-log-view';
import { AUDIT_READ_PERMISSION } from '@/features/audit/permissions';
import { getDashboardAccess } from '@/features/dashboard/access';

export const metadata: Metadata = {
  title: 'Activity log · Dashboard · IEEE CS LU SB Chapter',
};

/**
 * Executive Admin and above (ADM-06). The 403 here only spares a Department Admin a page whose
 * every request the API would refuse; the API's `audit.read` check is the real one (ROLE-01).
 */
export default async function AuditLogPage() {
  const access = await getDashboardAccess();
  // The layout shows the "couldn't load" message in this case and renders no page.
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(AUDIT_READ_PERMISSION)) forbidden();

  return <AuditLogView />;
}
