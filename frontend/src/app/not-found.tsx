import { Compass } from 'lucide-react';
import Link from 'next/link';
import { IconTile } from '@/components/shared/icon-tile';
import { buttonClassName } from '@/components/ui/button';

export const metadata = { title: 'Page not found' };

/** Every address that leads nowhere, answered with HTTP 404 and `noindex` (NFR-04). */
export default function NotFound() {
  return (
    <div className="page-container flex justify-center py-3xl lg:py-4xl">
      <div className="animate-enter flex w-full max-w-128 flex-col items-start gap-md">
        <IconTile>
          <Compass strokeWidth={1.5} />
        </IconTile>
        <p className="type-caption text-muted">Error 404</p>
        <h1 className="type-h1 text-primary">We can’t find this page</h1>
        <p className="type-body text-secondary">
          The address may be mistyped, or what was here has been taken off the
          website.
        </p>
        <div className="flex flex-wrap gap-md">
          <Link href="/" className={buttonClassName('primary')}>
            Go to the home page
          </Link>
          <Link href="/events" className={buttonClassName('secondary')}>
            See our events
          </Link>
        </div>
      </div>
    </div>
  );
}
