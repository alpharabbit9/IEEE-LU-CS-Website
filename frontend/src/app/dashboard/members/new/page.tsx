import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { getDashboardAccess } from '@/features/dashboard/access';
import { NewMemberView } from '@/features/members/components/admin/new-member-view';
import { MEMBER_MANAGE_PERMISSION } from '@/features/members/permissions';

export const metadata: Metadata = {
  title: 'Add a member',
};

export default async function NewMemberPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(MEMBER_MANAGE_PERMISSION)) {
    forbidden();
  }
  return <NewMemberView />;
}
