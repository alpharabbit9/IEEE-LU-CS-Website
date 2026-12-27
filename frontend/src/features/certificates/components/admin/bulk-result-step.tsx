import { BadgeCheck } from 'lucide-react';
import Link from 'next/link';
import { IconTile } from '@/components/shared/icon-tile';
import { Button, buttonClassName } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { BulkResult, CertifiableEvent } from '../../types';

export function BulkResultStep({
  event,
  result: { issued, skipped },
  onAgain,
}: {
  event: CertifiableEvent;
  result: BulkResult;
  onAgain: () => void;
}) {
  return (
    <>
      <div className={cn(CARD, 'flex items-start gap-md p-lg')}>
        <IconTile tone="success" className="rounded-pill">
          <BadgeCheck strokeWidth={1.5} />
        </IconTile>
        <div className="flex min-w-0 flex-col gap-sm">
          <p className="type-h4 break-words text-primary tabular-nums">
            {issued === 1 ? '1 certificate' : `${issued} certificates`} issued
            for {event.title}
          </p>
          {skipped.length > 0 && (
            <p className="type-body break-words text-secondary">
              Skipped, because they already had one: {skipped.join(', ')}.
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-md">
        <Link href="/dashboard/certificates" className={buttonClassName()}>
          See all certificates
        </Link>
        <Button variant="secondary" onClick={onAgain}>
          Issue for another event
        </Button>
      </div>
    </>
  );
}
