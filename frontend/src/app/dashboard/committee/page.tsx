import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { getDashboardAccess } from '@/features/dashboard/access';
import { CommitteeView } from '@/features/organization/components/admin/committee-view';
import { POSITION_MANAGE_PERMISSION } from '@/features/organization/permissions';

export const metadata: Metadata = {
  title: 'Executive Committee',
};

/** MEM-17. The API checks the permission on every request. */
export default async function DashboardCommitteePage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(POSITION_MANAGE_PERMISSION)) {
    forbidden();
  }
  return <CommitteeView />;
}
