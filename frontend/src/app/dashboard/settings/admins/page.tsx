import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { AdminAccountsView } from '@/features/admin-accounts/components/admin-accounts-view';
import { ADMIN_MANAGE_PERMISSION } from '@/features/admin-accounts/permissions';
import { getDashboardAccess } from '@/features/dashboard/access';

export const metadata: Metadata = {
  title: 'Admin accounts · Dashboard · IEEE CS LU SB Chapter',
};

/**
 * Super Admin only (prd.md §3.4). The 403 here only spares other admins a page whose every
 * request the API would refuse; the API's `admin.manage` check is the real one (ROLE-01).
 */
export default async function AdminAccountsPage() {
  const access = await getDashboardAccess();
  // The layout shows the "couldn't load" message in this case and renders no page.
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(ADMIN_MANAGE_PERMISSION))
    forbidden();

  return <AdminAccountsView selfId={access.session.member.id} />;
}
