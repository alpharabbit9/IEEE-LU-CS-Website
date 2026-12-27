import { LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { IconTile } from '@/components/shared/icon-tile';
import { buttonClassName } from '@/components/ui/button';

/**
 * Rendered by `forbidden()` with HTTP 403 and a `noindex` robots tag (ADR 0007 §4). A signed-in
 * visitor sees it, so the header still offers the Profile menu and Log out.
 */
export default function Forbidden() {
  return (
    <div className="page-container flex justify-center py-3xl lg:py-4xl">
      <div className="animate-enter flex w-full max-w-128 flex-col items-start gap-md">
        <IconTile>
          <LockKeyhole strokeWidth={1.5} />
        </IconTile>
        <p className="type-caption text-muted">Error 403</p>
        <h1 className="type-h1 text-primary">
          You don’t have access to this page
        </h1>
        <p className="type-body text-secondary">
          Your account isn’t allowed to open it. If you think it should be, ask
          a chapter admin.
        </p>
        <Link href="/" className={buttonClassName('primary')}>
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
