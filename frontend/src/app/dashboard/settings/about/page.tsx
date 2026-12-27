import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { AboutEditorView } from '@/features/about/components/about-editor-view';
import { getDashboardAccess } from '@/features/dashboard/access';
import { SETTINGS_MANAGE_PERMISSION } from '@/features/settings/permissions';

export const metadata: Metadata = {
  title: 'About page',
};

/** Super Admin only (NC-14, ADR 0012 §3); the API's `settings.manage` check is the real one. */
export default async function AboutSettingsPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(SETTINGS_MANAGE_PERMISSION))
    forbidden();

  return <AboutEditorView />;
}
