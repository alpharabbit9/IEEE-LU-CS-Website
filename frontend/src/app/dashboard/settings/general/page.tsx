import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { getDashboardAccess } from '@/features/dashboard/access';
import { SiteSettingsView } from '@/features/settings/components/site-settings-view';
import { SETTINGS_MANAGE_PERMISSION } from '@/features/settings/permissions';

export const metadata: Metadata = {
  title: 'Site details · Dashboard · IEEE CS LU SB Chapter',
};

/**
 * Super Admin only (prd.md §3.4 "Website settings", ADM-07). The 403 here only spares other admins
 * a page whose every request the API would refuse; the API's `settings.manage` check is the real
 * one (ROLE-01).
 */
export default async function SiteSettingsPage() {
  const access = await getDashboardAccess();
  // The layout shows the "couldn't load" message in this case and renders no page.
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(SETTINGS_MANAGE_PERMISSION))
    forbidden();

  return <SiteSettingsView />;
}
