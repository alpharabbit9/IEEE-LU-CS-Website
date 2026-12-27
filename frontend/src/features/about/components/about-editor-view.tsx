'use client';

import { PageHeader } from '@/components/shared/page-header';
import { TextLink } from '@/components/ui/text-link';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ToastProvider } from '@/components/ui/toast';
import { useAboutContent } from '../hooks/use-about-content';
import { AboutEditorForm } from './about-editor-form';

/** `/dashboard/settings/about` (ABT-05). Shaping only: the API decides and sanitises. */
export function AboutEditorView() {
  const about = useAboutContent();

  return (
    <ToastProvider>
      <div className="flex flex-col gap-lg">
        <PageHeader title="About page">
          The text on the public <TextLink href="/about">About page</TextLink>.
        </PageHeader>
        {about.isPending && (
          <div className="flex flex-col gap-md">
            <span className="sr-only" role="status">
              Loading the About page…
            </span>
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        )}
        {about.isError && (
          <Alert variant="error">
            We could not load the About page. Try again in a moment.
          </Alert>
        )}
        {about.data && <AboutEditorForm content={about.data} />}
      </div>
    </ToastProvider>
  );
}
