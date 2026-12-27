import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { getDashboardAccess } from '@/features/dashboard/access';
import { MembersView } from '@/features/members/components/admin/members-view';
import {
  MEMBER_MANAGE_PERMISSION,
  MEMBER_READ_PERMISSION,
} from '@/features/members/permissions';

export const metadata: Metadata = {
  title: 'Members',
};

/** ADM-01, ADM-03. The API checks the permissions on every request. */
export default async function DashboardMembersPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  const { permissions } = access.session;
  if (!permissions.includes(MEMBER_READ_PERMISSION)) forbidden();
  return (
    <MembersView canManage={permissions.includes(MEMBER_MANAGE_PERMISSION)} />
  );
}
