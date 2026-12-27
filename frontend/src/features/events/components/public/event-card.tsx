import { Clock, MapPin, Video } from 'lucide-react';
import Link from 'next/link';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { eventWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { EventCard as Event } from '../../types';
import { EventStatusBadge } from '../event-status-badge';
import { EventBanner } from './event-banner';

/** EVT-04. The whole card is one link; the calendar tile sits on the banner's lower edge. */
export function EventCard({
  event,
  headingLevel: Heading = 'h2',
  priority = false,
}: {
  event: Event;
  headingLevel?: 'h2' | 'h3';
  /** For the first card of a page: its picture is on the screen at once. */
  priority?: boolean;
}) {
  const { title, summary, category, status, venue, isOnline } = event;
  const when = eventWhen(event.startAt, event.endAt);
  const Place = isOnline ? Video : MapPin;
  return (
    <Link
      href={`/events/${event.slug}`}
      className={cn(
        CARD,
        CARD_LINK,
        'group relative flex flex-1 flex-col overflow-hidden',
      )}
    >
      <span className="relative block aspect-video overflow-hidden">
        <EventBanner
          bannerUrl={event.bannerUrl}
          priority={priority}
          sizes="(min-width: 64rem) 368px, (min-width: 40rem) 45vw, 90vw"
          className="transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-105"
        />
      </span>
      <span
        aria-hidden
        className="h-1 origin-left scale-x-0 bg-primary-500 transition-[scale] duration-slow ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
      <span className="flex flex-1 flex-col gap-sm p-lg pt-md">
        <span className="flex items-end justify-between gap-md">
          <span
            aria-hidden
            className="relative z-10 -mt-2xl flex w-16 flex-col items-center rounded-sm bg-surface-card pt-xs pb-sm shadow-md"
          >
            <span className="type-caption text-muted">{when.month}</span>
            <span className="type-h2 leading-none text-primary tabular-nums">
              {when.day}
            </span>
          </span>
          <EventStatusBadge status={status} />
        </span>
        <span className="type-small text-muted">{category.name}</span>
        <Heading className="type-h4 text-balance break-words text-primary decoration-primary-500 decoration-2 underline-offset-4 group-hover:underline">
          {title}
        </Heading>
        {summary && (
          <span className="line-clamp-2 type-small text-pretty text-secondary">
            {summary}
          </span>
        )}
        <span className="mt-auto flex flex-col gap-xs border-t border-border pt-md type-small text-secondary">
          <span className="flex items-center gap-sm">
            <Clock aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
            {when.date}
          </span>
          {(venue || isOnline) && (
            <span className="flex items-center gap-sm">
              <Place
                aria-hidden
                strokeWidth={1.5}
                className="size-4 shrink-0"
              />
              <span className="truncate">{venue ?? 'Online'}</span>
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
