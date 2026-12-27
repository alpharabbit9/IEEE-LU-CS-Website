'use client';

import { ArrowDown, ArrowUp, Mic, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { useNotify } from '@/components/ui/toast';
import { MemberAvatar } from '@/features/members/components/member-avatar';
import { cn } from '@/lib/utils';
import { eventErrorMessage } from '../../error-messages';
import { useChangeEvents } from '../../hooks/use-events';
import type { AdminEvent, AdminSpeaker } from '../../types';
import { SpeakerDialog } from './speaker-dialog';

/** EVT-08. Every change is saved at once, in the order shown on the event page. */
export function SpeakersEditor({ event }: { event: AdminEvent }) {
  const { speakers } = event;
  const [error, setError] = useState<string | null>(null);
  const change = useChangeEvents();

  const move = async (speaker: AdminSpeaker, direction: 'up' | 'down') => {
    setError(null);
    try {
      await change.mutateAsync({
        path: `/${event.id}/speakers/${speaker.id}/move`,
        method: 'POST',
        body: { direction },
      });
    } catch (caught) {
      setError(eventErrorMessage(caught));
    }
  };

  return (
    <section className={cn(CARD, 'flex flex-col gap-lg p-lg')}>
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h2 className="type-h3 text-primary">Speakers</h2>
          <p className="type-body text-secondary">
            Members of the chapter or guests, in the order of the event page.
          </p>
        </div>
        <SpeakerDialog
          event={event}
          trigger={
            <Button>
              <Plus aria-hidden strokeWidth={1.5} className="size-5" />
              Add a speaker
            </Button>
          }
        />
      </div>
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      {speakers.length === 0 ? (
        <EmptyList icon={Mic} isInset>
          No speakers yet.
        </EmptyList>
      ) : (
        <ol className="flex flex-col divide-y divide-border">
          {speakers.map((speaker, index) => (
            <li
              key={speaker.id}
              className="flex flex-wrap items-center gap-md py-md"
            >
              <MemberAvatar
                name={speaker.name}
                photoUrl={speaker.photoUrl}
                sizes="48px"
                className="size-12 rounded-sm type-body font-medium"
              />
              <span className="flex min-w-40 flex-1 flex-col">
                <span className="type-body font-medium break-words text-primary">
                  {speaker.name}
                </span>
                <span className="type-small text-secondary">
                  {[speaker.memberId ? 'Member' : 'Guest', speaker.designation]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <span className="flex gap-xs">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${speaker.name} up`}
                  disabled={change.isPending || index === 0}
                  onClick={() => move(speaker, 'up')}
                >
                  <ArrowUp aria-hidden strokeWidth={1.5} className="size-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${speaker.name} down`}
                  disabled={change.isPending || index === speakers.length - 1}
                  onClick={() => move(speaker, 'down')}
                >
                  <ArrowDown aria-hidden strokeWidth={1.5} className="size-5" />
                </Button>
                <SpeakerDialog
                  event={event}
                  speaker={speaker}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${speaker.name}`}
                    >
                      <Pencil
                        aria-hidden
                        strokeWidth={1.5}
                        className="size-5"
                      />
                    </Button>
                  }
                />
                <RemoveSpeaker eventId={event.id} speaker={speaker} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function RemoveSpeaker({
  eventId,
  speaker,
}: {
  eventId: string;
  speaker: AdminSpeaker;
}) {
  const change = useChangeEvents();
  const notify = useNotify();
  return (
    <ConfirmDialog
      destructive
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remove ${speaker.name}`}
        >
          <Trash2 aria-hidden strokeWidth={1.5} className="size-5" />
        </Button>
      }
      title={`Remove ${speaker.name} from the speakers?`}
      text="Their name disappears from the event page. A member’s own profile is not touched."
      confirm="Remove speaker"
      errorMessage={eventErrorMessage}
      onConfirm={async () => {
        await change.mutateAsync({
          path: `/${eventId}/speakers/${speaker.id}`,
          method: 'DELETE',
        });
        notify('Speaker removed', speaker.name);
      }}
    />
  );
}
