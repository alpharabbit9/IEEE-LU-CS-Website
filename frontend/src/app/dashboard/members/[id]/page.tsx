import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { getDashboardAccess } from '@/features/dashboard/access';
import { MemberDetailView } from '@/features/members/components/admin/member-detail-view';
import {
  MEMBER_MANAGE_PERMISSION,
  MEMBER_READ_PERMISSION,
  MEMBER_UPDATE_PERMISSION,
} from '@/features/members/permissions';
import { MemberPositions } from '@/features/organization/components/admin/member-positions';
import { POSITION_MANAGE_PERMISSION } from '@/features/organization/permissions';

export const metadata: Metadata = {
  title: 'Member',
};

export default async function DashboardMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  const { permissions } = access.session;
  if (!permissions.includes(MEMBER_READ_PERMISSION)) forbidden();
  const { id } = await params;
  return (
    <MemberDetailView
      id={id}
      canUpdate={permissions.includes(MEMBER_UPDATE_PERMISSION)}
      canManage={permissions.includes(MEMBER_MANAGE_PERMISSION)}
    >
      {permissions.includes(POSITION_MANAGE_PERMISSION) && (
        <MemberPositions memberId={id} />
      )}
    </MemberDetailView>
  );
}
