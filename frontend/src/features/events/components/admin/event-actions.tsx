'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useNotify } from '@/components/ui/toast';
import { eventErrorMessage } from '../../error-messages';
import { useChangeEvents } from '../../hooks/use-events';
import type { AdminEvent, EventRights } from '../../types';

/** Publish, back to draft, archive and restore. Only what takes something away asks first (ADM-05). */
export function EventActions({
  event,
  rights,
}: {
  event: AdminEvent;
  rights: EventRights;
}) {
  const [error, setError] = useState<string | null>(null);
  const change = useChangeEvents();
  const notify = useNotify();
  const { id, title, publishedAt, deletedAt } = event;

  const post = (path: string) =>
    change.mutateAsync({ path: `/${id}${path}`, method: 'POST' });
  const run = async (path: string, done: string) => {
    setError(null);
    try {
      await post(path);
      notify(done, title);
    } catch (caught) {
      setError(eventErrorMessage(caught));
    }
  };

  return (
    <div className="flex shrink-0 flex-col gap-sm sm:max-w-96 sm:items-end">
      <div className="flex flex-wrap gap-sm">
        {deletedAt
          ? rights.canArchive && (
              <Button
                loading={change.isPending}
                onClick={() => run('/restore', 'Event restored as a draft')}
              >
                Restore event
              </Button>
            )
          : rights.canPublish &&
            (publishedAt ? (
              <ConfirmDialog
                trigger={<Button variant="secondary">Back to draft</Button>}
                title={`Take “${title}” off the website?`}
                text="Its page closes until you publish it again. Nothing is lost."
                confirm="Back to draft"
                errorMessage={eventErrorMessage}
                onConfirm={async () => {
                  await post('/unpublish');
                  notify('Event is a draft again', title);
                }}
              />
            ) : (
              <Button
                loading={change.isPending}
                onClick={() => run('/publish', 'Event published')}
              >
                Publish
              </Button>
            ))}
        {!deletedAt && rights.canArchive && (
          <ConfirmDialog
            destructive
            trigger={<Button variant="destructive">Archive</Button>}
            title={`Archive “${title}”?`}
            text="It disappears from the website and from this list. You can restore it later. An event that is over does not need this: it stays on the website as part of the history."
            confirm="Archive event"
            errorMessage={eventErrorMessage}
            onConfirm={async () => {
              await change.mutateAsync({ path: `/${id}`, method: 'DELETE' });
              notify('Event archived', title);
            }}
          />
        )}
      </div>
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </div>
  );
}
