import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { StatisticsView } from '@/features/statistics/components/statistics-view';
import { getDashboardAccess } from '@/features/dashboard/access';
import { SETTINGS_MANAGE_PERMISSION } from '@/features/settings/permissions';

export const metadata: Metadata = {
  title: 'Impact numbers',
};

/** Super Admin only (ADM-07, ADR 0037); the API's `settings.manage` check is the real one. */
export default async function StatisticsSettingsPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(SETTINGS_MANAGE_PERMISSION))
    forbidden();

  return <StatisticsView />;
}
