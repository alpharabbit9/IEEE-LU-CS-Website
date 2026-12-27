'use client';

import { RotateCw, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { IconTile } from '@/components/shared/icon-tile';
import { Button } from '@/components/ui/button';
import { reportBrowserError } from '@/lib/monitoring/report-browser-error';

/** When a page breaks: the header and footer stay, and trying again often helps (ADM-01). */
export default function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // An error with a digest happened on the server, which has reported it already.
    if (!error.digest) void reportBrowserError(error);
  }, [error]);
  return (
    <div className="page-container flex justify-center py-3xl lg:py-4xl">
      <div
        role="alert"
        className="flex w-full max-w-128 flex-col items-start gap-md"
      >
        <IconTile>
          <TriangleAlert strokeWidth={1.5} />
        </IconTile>
        <h1 className="type-h1 text-primary">Something went wrong</h1>
        <p className="type-body text-secondary">
          This page could not be shown. Try again; if it keeps happening, tell
          us through the contact page.
        </p>
        <Button onClick={reset}>
          <RotateCw aria-hidden strokeWidth={1.5} className="size-5" />
          Try again
        </Button>
        {error.digest && (
          <p className="type-caption text-muted">Reference {error.digest}</p>
        )}
      </div>
    </div>
  );
}
