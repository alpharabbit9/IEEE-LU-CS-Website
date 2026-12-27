'use client';

import { Reply } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { formatWhen } from '@/lib/dates';
import { useChangeMessageStatus } from '../hooks/use-contact-messages';
import {
  type ContactMessage,
  type ContactStatus,
  STATUS_LABELS,
} from '../types';

const ACTIONS: { status: ContactStatus; label: string }[] = [
  { status: 'RESOLVED', label: 'Mark as resolved' },
  { status: 'NEW', label: 'Mark as new' },
  { status: 'SPAM', label: 'Mark as spam' },
];

/** One message in full. React writes it as text, so nothing a visitor typed can run. */
export function ContactMessagePanel({
  message,
  onChange,
  onClose,
}: {
  message: ContactMessage | null;
  onChange: (message: ContactMessage) => void;
  onClose: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const change = useChangeMessageStatus();

  const mark = async (id: string, status: ContactStatus) => {
    setFailed(false);
    try {
      onChange(await change.mutateAsync({ id, status }));
    } catch {
      setFailed(true);
    }
  };

  return (
    <Sheet open={message !== null} onOpenChange={(open) => !open && onClose()}>
      {message && (
        <SheetContent side="right" closeLabel="Close message">
          <SheetTitle className="pr-2xl break-words">
            {message.subject}
          </SheetTitle>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-md gap-y-sm type-small">
            <dt className="text-muted">From</dt>
            <dd className="break-words text-primary">
              {message.name}
              <br />
              {message.email}
            </dd>
            <dt className="text-muted">Received</dt>
            <dd className="text-primary">{formatWhen(message.createdAt)}</dd>
            <dt className="text-muted">Status</dt>
            <dd className="text-primary" aria-live="polite">
              {STATUS_LABELS[message.status]}
              {message.handledAt &&
                `, ${message.handledBy ?? 'unknown account'}, ${formatWhen(message.handledAt)}`}
            </dd>
          </dl>
          <p className="border-y border-border py-md type-body break-words whitespace-pre-wrap text-primary">
            {message.message}
          </p>
          {failed && (
            <Alert variant="error">
              The status was not changed. Try again in a moment.
            </Alert>
          )}
          <div className="flex flex-wrap gap-sm">
            <a
              href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
              className={buttonClassName('primary')}
            >
              <Reply aria-hidden strokeWidth={1.5} className="size-5" />
              Reply by email
            </a>
            {ACTIONS.filter(({ status }) => status !== message.status).map(
              ({ status, label }) => (
                <Button
                  key={status}
                  variant="secondary"
                  disabled={change.isPending}
                  onClick={() => mark(message.id, status)}
                >
                  {label}
                </Button>
              ),
            )}
          </div>
        </SheetContent>
      )}
    </Sheet>
  );
}
