'use client';

import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs';
import { BackLink, TextLink } from '@/components/ui/text-link';
import { ToastProvider, useNotify } from '@/components/ui/toast';
import { eventWhen, formatWhen } from '@/lib/dates';
import { useEvent } from '../../hooks/use-events';
import type { AdminEvent, EventRights } from '../../types';
import { EventStatusBadge } from '../event-status-badge';
import { EventActions } from './event-actions';
import { EventForm } from './event-form';
import { PublicationBadge } from './events-view';
import { ParticipantsPanel } from './participants-panel';
import { RegistrationSettings } from './registration-settings';
import { ReportForm } from './report-form';
import { SpeakersEditor } from './speakers-editor';

/** `/dashboard/events/[id]`: the event, whether it is public, and everything that belongs to it. */
export function EventDetailView({
  id,
  rights,
}: {
  id: string;
  rights: EventRights;
}) {
  const { data, isPending, isError } = useEvent(id);
  return (
    <ToastProvider>
      <div className="flex max-w-224 flex-col gap-lg">
        <BackLink href="/dashboard/events">All events</BackLink>
        {isPending && (
          <div className="flex flex-col gap-md">
            <span className="sr-only" role="status">
              Loading the event…
            </span>
            <Skeleton className="h-20 w-2/3" />
            <Skeleton className="h-64 w-full" />
          </div>
        )}
        {isError && (
          <Alert variant="error">
            We could not load this event. It may not exist.
          </Alert>
        )}
        {data && <Record event={data} rights={rights} />}
      </div>
    </ToastProvider>
  );
}

function Record({ event, rights }: { event: AdminEvent; rights: EventRights }) {
  const notify = useNotify();
  const { title, slug, publishedAt, deletedAt } = event;
  const editable = rights.canUpdate && !deletedAt;
  return (
    <>
      <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-sm">
          <h1 className="type-h1 break-words text-primary">{title}</h1>
          <div className="flex flex-wrap items-center gap-sm type-small text-secondary">
            <PublicationBadge event={event} />
            <EventStatusBadge status={event.status} />
            <span>{eventWhen(event.startAt, event.endAt).date}</span>
            {publishedAt && !deletedAt && (
              <TextLink href={`/events/${slug}`}>View public page</TextLink>
            )}
          </div>
        </div>
        <EventActions event={event} rights={rights} />
      </div>

      {deletedAt && (
        <p className="rounded-md border border-border bg-surface-card p-md type-body text-secondary">
          Archived on {formatWhen(deletedAt)}. Restore the event to edit it.
        </p>
      )}
      {editable && (
        <Tabs defaultValue="details" className="flex flex-col gap-lg">
          <TabsList className="overflow-x-auto" aria-label="Parts of the event">
            <TabsTab value="details">Details</TabsTab>
            <TabsTab value="speakers">Speakers</TabsTab>
            <TabsTab value="registration">Registration</TabsTab>
            {rights.canManageParticipants && (
              <TabsTab value="participants">Participants</TabsTab>
            )}
            <TabsTab value="report">Report</TabsTab>
          </TabsList>
          {/* Kept mounted, so switching tabs never throws away what was typed. */}
          <TabsPanel value="details" keepMounted>
            <EventForm
              event={event}
              onSaved={() => notify('Changes saved', title)}
            />
          </TabsPanel>
          <TabsPanel value="speakers" keepMounted>
            <SpeakersEditor event={event} />
          </TabsPanel>
          <TabsPanel value="registration" keepMounted>
            <RegistrationSettings event={event} rights={rights} />
          </TabsPanel>
          {rights.canManageParticipants && (
            <TabsPanel value="participants">
              <ParticipantsPanel event={event} />
            </TabsPanel>
          )}
          <TabsPanel value="report" keepMounted>
            <ReportForm event={event} />
          </TabsPanel>
        </Tabs>
      )}
    </>
  );
}
