import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { getDashboardAccess } from '@/features/dashboard/access';
import { HomeSectionsView } from '@/features/settings/components/home-sections-view';
import { SETTINGS_MANAGE_PERMISSION } from '@/features/settings/permissions';

export const metadata: Metadata = {
  title: 'Home page',
};

/** Super Admin only (ADM-07, ADR 0038); the API's `settings.manage` check is the real one. */
export default async function HomeSectionsPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(SETTINGS_MANAGE_PERMISSION))
    forbidden();

  return <HomeSectionsView />;
}
