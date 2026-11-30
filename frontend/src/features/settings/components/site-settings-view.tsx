'use client';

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
      <div className="flex max-w-192 flex-col gap-lg">
        <div className="flex flex-col gap-xs">
          <h1 className="type-h1 text-primary">Site details</h1>
          <p className="type-body text-secondary">
            The chapter details, contact information and links shown in the
            footer of every public page.
          </p>
        </div>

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
