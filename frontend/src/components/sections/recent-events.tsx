'use client';

import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type {
  CategoryRef,
  EventCard,
  EventStatus,
} from '@/features/events/types';
import { useLinkMenu } from '@/components/navigation/use-link-menu';
import { Photo } from '@/components/shared/photo';
import { eventWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';

const LABELS: Record<EventStatus, string> = {
  ONGOING: 'On now',
  UPCOMING: 'Coming up',
  COMPLETED: 'Recently',
};

/**
 * HOME-05: a schedule, the most current first. On a wide screen the picture beside it, with its
 * caption, belongs to the event under the pointer or with focus. On a narrow one the first event carries
 * the picture itself and the past ones are left to the events page.
 */
export function RecentEvents({
  groups,
  categories = [],
}: {
  groups: { status: EventStatus; events: EventCard[] }[];
  categories?: CategoryRef[];
}) {
  const filled = groups.filter(({ events }) => events.length > 0);
  const all = filled.flatMap(({ events }) => events);
  const [active, setActive] = useState(all[0]?.slug);
  const shown = all.find(({ slug }) => slug === active) ?? all[0];
  if (all.length === 0 && categories.length === 0) return null;

  return (
    <section className="relative isolate overflow-x-clip pt-lg">
      <div
        aria-hidden
        className="dusk absolute inset-x-0 top-0 -z-10 h-[min(90svh,48rem)]"
      />
      {/* The strip above the card belongs to the dark hero for the floating bar. */}
      <div
        aria-hidden
        data-bar-dark
        className="absolute inset-x-0 top-0 -z-10 h-lg"
      />
      <div className="tilt-in page-container">
        {/* Narrower than the page, so its sides show it tilting. Inside the card its own padding is the edge that things run to. */}
        <div className="flex flex-col gap-xl ember rounded-3xl border-4 border-page px-(--page-gutter) py-lg shadow-lg [--page-gutter:var(--space-md)] sm:[--page-gutter:var(--space-lg)] lg:mx-auto lg:w-[max(58rem,min(83vw,70.5rem),74vw)] lg:max-w-full lg:border-6 lg:py-xl lg:[--page-gutter:var(--space-xl)] min-[110rem]:[--page-gutter:var(--space-2xl)]">
          <div className="flex items-center justify-between gap-md">
            <h2 className="type-display text-primary">Events</h2>
            <EventsMenu categories={categories} />
          </div>
          {all.length > 0 && (
            <div className="grid gap-xl lg:grid-cols-2 lg:gap-3xl">
              <Link
                href={`/events/${all[0].slug}`}
                className="flex flex-col gap-md lg:hidden"
              >
                <span className="relative block aspect-video overflow-hidden rounded-lg bg-border">
                  <Poster event={all[0]} />
                </span>
                <Caption event={all[0]} />
              </Link>
              <div aria-hidden className="flex flex-col gap-lg max-lg:hidden">
                <div className="relative min-h-80 flex-1 overflow-hidden rounded-lg bg-border">
                  {all.map((event) => (
                    <Poster
                      key={event.slug}
                      event={event}
                      isShown={event === shown}
                    />
                  ))}
                </div>
                <Caption event={shown} />
              </div>
              <div className="flex flex-col gap-lg">
                {filled.map(({ status, events }, index) => (
                  <div
                    key={status}
                    className={cn(
                      'flex flex-col gap-sm',
                      // Its only event is the one with the picture above, or it is over.
                      ((index === 0 && events.length === 1) ||
                        (index > 0 && status === 'COMPLETED')) &&
                        'max-lg:hidden',
                    )}
                  >
                    <h3 className="type-body-lg text-secondary">
                      {LABELS[status]}
                    </h3>
                    <ul className="flex flex-col gap-sm">
                      {events.map((event) => (
                        <li
                          key={event.slug}
                          className={cn(event === all[0] && 'max-lg:hidden')}
                        >
                          <Row
                            event={event}
                            isActive={event.slug === active}
                            onActive={() => setActive(event.slug)}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Row({
  event,
  isActive,
  onActive,
}: {
  event: EventCard;
  isActive: boolean;
  onActive: () => void;
}) {
  const { slug, title, category, venue, isOnline } = event;
  const { day, month } = eventWhen(event.startAt, event.endAt);
  const place = venue ?? (isOnline ? 'Online' : null);
  return (
    <Link
      href={`/events/${slug}`}
      onPointerEnter={onActive}
      onFocus={onActive}
      className={cn(
        'group/glass block rounded-lg transition-opacity duration-base',
        !isActive && 'lg:opacity-80',
      )}
    >
      <span className="glass-lift grid grid-cols-[4rem_minmax(0,1fr)] gap-sm p-md sm:grid-cols-[5rem_minmax(0,1fr)]">
        {/* Always there on a narrow screen, where nothing hovers. */}
        <span
          aria-hidden
          className="glass absolute inset-0 -z-10 rounded-lg group-hover/glass:opacity-100 group-focus-visible/glass:opacity-100 lg:not-group-hover/glass:not-group-focus-visible/glass:opacity-0"
        />
        <span
          aria-hidden
          className="glass-rest absolute inset-0 -z-10 rounded-lg group-hover/glass:opacity-0 group-focus-visible/glass:opacity-0 max-lg:hidden"
        />
        <span className="flex flex-col text-primary tabular-nums">
          <span className="type-h2">{day}</span>{' '}
          <span className="type-body text-secondary">{month}</span>
        </span>
        <span className="flex min-w-0 flex-col justify-center gap-xs border-l border-border pl-md">
          <span className="type-h3 text-balance break-words text-primary">
            {title}
          </span>
          <span className="type-body text-secondary">
            {place ? `${category.name}, ${place}` : category.name}
          </span>
        </span>
      </span>
    </Link>
  );
}

/** The way to all events, or to those of one kind (EVT-03). */
function EventsMenu({ categories }: { categories: CategoryRef[] }) {
  const { open, close, containerRef, triggerProps, listProps } =
    useLinkMenu<HTMLElement>();
  const label = (
    <span className="glass-lift flex items-center gap-sm rounded-[inherit] px-md py-sm type-body-lg font-medium text-primary">
      <span
        aria-hidden
        className="glass absolute inset-0 -z-10 rounded-[inherit]"
      />
      All events
      {categories.length > 0 && (
        <ChevronDown
          aria-hidden
          strokeWidth={1.75}
          className={cn(
            'size-5 transition-transform duration-base ease-out',
            open && 'rotate-180',
          )}
        />
      )}
    </span>
  );
  // The link or button itself stays where it is while its glass rises, so the pointer does not lose it.
  const className = 'group/glass block shrink-0 rounded-lg';
  if (categories.length === 0)
    return (
      <Link href="/events" className={className}>
        {label}
      </Link>
    );
  return (
    <nav
      ref={containerRef}
      aria-label="Event categories"
      className="relative z-10"
    >
      <button type="button" {...triggerProps} className={className}>
        {label}
      </button>
      <ul
        {...listProps}
        className="absolute top-full right-0 mt-sm max-h-[min(70svh,32rem)] w-64 overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface-inverse p-sm shadow-lg transition-[opacity,translate] duration-base ease-out sm:w-104 sm:columns-2 sm:gap-xs starting:-translate-y-2 starting:opacity-0"
      >
        {[{ slug: '', name: 'All events' }, ...categories].map(
          ({ slug, name }) => (
            <li key={slug} className="break-inside-avoid">
              <Link
                href={slug ? `/events?category=${slug}` : '/events'}
                prefetch={false}
                onClick={() => close(false)}
                className="flex min-h-11 items-center rounded-md px-sm type-body text-primary transition-colors duration-fast hover:bg-(--text-inverse) hover:text-on-primary focus-visible:-outline-offset-2"
              >
                {name}
              </Link>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

/** The banner, or the date set large while there is none. */
function Poster({
  event,
  isShown = true,
}: {
  event: EventCard;
  isShown?: boolean;
}) {
  const { day, month } = eventWhen(event.startAt, event.endAt);
  return (
    <span
      className={cn(
        'absolute inset-0 transition-opacity duration-base',
        !isShown && 'opacity-0',
      )}
    >
      {event.bannerUrl ? (
        <Photo src={event.bannerUrl} sizes="(min-width: 64rem) 64vw, 95vw" />
      ) : (
        <span className="inverse-surface absolute inset-0 flex items-end p-lg type-hero">
          {day} {month}
        </span>
      )}
    </span>
  );
}

/** What the picture shows: when it is, its name and where. */
function Caption({ event }: { event: EventCard }) {
  const { day, month } = eventWhen(event.startAt, event.endAt);
  const place = event.venue ?? (event.isOnline ? 'Online' : null);
  return (
    <span className="flex flex-col gap-xs">
      <span className="type-h2 text-balance break-words text-primary">
        {event.title}
      </span>
      <span className="type-body text-secondary">
        {LABELS[event.status]}, {day} {month}
        {place && `, ${place}`}
      </span>
    </span>
  );
}
