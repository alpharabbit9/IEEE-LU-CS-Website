'use client';

import { PageHeader } from '@/components/shared/page-header';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ToastProvider } from '@/components/ui/toast';
import { SETTINGS_MESSAGES } from '../error-messages';
import { useSiteSettings } from '../hooks/use-site-settings';
import { SiteSettingsForm } from './site-settings-form';

/** `/dashboard/settings/general` (plan.md Phase 09). Shaping only: the API decides. */
export function SiteSettingsView() {
  const settings = useSiteSettings();

  return (
    <ToastProvider>
      <div className="flex max-w-200 flex-col gap-lg">
        <PageHeader title="Site details">
          The chapter details, contact information and links shown in the footer
          of every public page.
        </PageHeader>

        {settings.isPending && (
          <div className="flex flex-col gap-sm">
            <span className="sr-only" role="status">
              Loading settings…
            </span>
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}
        {settings.isError && (
          <Alert variant="error">{SETTINGS_MESSAGES.loadSettingsFailed}</Alert>
        )}
        {settings.data && <SiteSettingsForm items={settings.data.items} />}
      </div>
    </ToastProvider>
  );
}
