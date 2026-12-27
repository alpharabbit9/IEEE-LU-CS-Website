import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { adminSections, getDashboardAccess } from '@/features/dashboard/access';
import { PartnersView } from '@/features/partners/components/partners-view';
import { GROUPS } from '@/features/partners/partner-text';
import { PARTNER_MANAGE_PERMISSION } from '@/features/partners/permissions';

export const metadata: Metadata = {
  title: 'Collaborations',
};

/** SPO-01, ADM-03. The API checks the permission and the section on every request. */
export default async function DashboardCollaborationsPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  const sections = adminSections(access.session);
  if (
    !access.session.permissions.includes(PARTNER_MANAGE_PERMISSION) ||
    (sections !== null && !sections.includes(GROUPS.collaborations.section))
  ) {
    forbidden();
  }

  return <PartnersView group="collaborations" />;
}
