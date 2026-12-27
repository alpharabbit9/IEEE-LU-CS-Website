'use client';

import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { formatWhen } from '@/lib/dates';
import {
  describeChange,
  describeEntry,
  recordLabel,
  viaLabel,
} from '../labels';
import type { AuditEntry } from '../types';

interface AuditEntryPanelProps {
  entry: AuditEntry | null;
  onClose: () => void;
}

/** "What changed" as readable text, never raw JSON (ADM-01). */
export function AuditEntryPanel({ entry, onClose }: AuditEntryPanelProps) {
  return (
    <Sheet open={entry !== null} onOpenChange={(open) => !open && onClose()}>
      {entry && (
        <SheetContent side="right" closeLabel="Close details">
          {/* Room on the right for the close button. */}
          <SheetTitle className="pr-2xl">{describeEntry(entry)}</SheetTitle>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-md gap-y-sm type-small">
            <Detail label="When">
              <time dateTime={entry.createdAt}>
                {formatWhen(entry.createdAt)}
              </time>
            </Detail>
            <Detail label="Who">{entry.actor.name}</Detail>
            {entry.subject && (
              <Detail label="About">{entry.subject.name}</Detail>
            )}
            <Detail label="Record">{recordLabel(entry.entityType)}</Detail>
            {entry.via && <Detail label="How">{viaLabel(entry.via)}</Detail>}
          </dl>

          <section className="flex flex-col gap-sm">
            <h3 className="type-h4 text-primary">What changed</h3>
            {entry.changes.length === 0 ? (
              <p className="type-small text-muted">
                No field details were recorded for this change.
              </p>
            ) : (
              <ul className="flex flex-col gap-xs type-small">
                {entry.changes.map((change) => {
                  const { label, text } = describeChange(change);
                  return (
                    <li key={change.field}>
                      <span className="font-medium">{label}:</span>{' '}
                      <span className="text-secondary">{text}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </SheetContent>
      )}
    </Sheet>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <dt className="text-secondary">{label}</dt>
      <dd className="text-primary">{children}</dd>
    </>
  );
}
