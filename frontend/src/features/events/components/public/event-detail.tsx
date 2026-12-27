import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock,
  FileDown,
  Images,
  type LucideIcon,
  MapPin,
  Users,
  Video,
} from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { ContentSection } from '@/components/shared/content-section';
import { IconTile } from '@/components/shared/icon-tile';
import { NetworkMotif } from '@/components/shared/network-motif';
import { Reveal } from '@/components/shared/reveal';
import { RichText } from '@/components/shared/rich-text';
import { buttonClassName } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';

import { BackLink } from '@/components/ui/text-link';
import { eventWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { PublicEvent } from '../../types';
import { EventStatusBadge } from '../event-status-badge';
import { EventBanner } from './event-banner';
import { EventParticipants } from './event-participants';
import { EventPartners } from './event-partners';
import { RegistrationBlock } from './registration-block';
import { EventSpeakers } from './event-speakers';

const order = (index: number) => ({ '--enter-index': index }) as CSSProperties;

/** EVT-07, EVT-08, EVT-10. A part without data is left out. */
export function EventDetail({ event }: { event: PublicEvent }) {
  const { title, summary, description, speakers, partners } = event;
  const { reportContent, reportFileUrl } = event;
  return (
    <article>
      <header className="inverse-surface relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 mask-b-from-40% mask-b-to-100% opacity-35 lg:left-1/3 lg:mask-l-from-30% lg:mask-l-to-100% lg:mask-b-from-100% lg:opacity-80">
          <EventBanner
            bannerUrl={event.bannerUrl}
            priority
            sizes="(min-width: 64rem) 67vw, 100vw"
          />
        </div>
        <div className="page-container flex min-h-[min(60svh,32rem)] flex-col items-start justify-end gap-md pt-2xl pb-3xl">
          <div className="animate-enter flex flex-wrap items-center gap-md">
            <EventStatusBadge status={event.status} />
            <span className="type-body font-medium">{event.category.name}</span>
          </div>
          <h1
            className="animate-enter max-w-[18ch] type-display text-balance break-words"
            style={order(1)}
          >
            {title}
          </h1>
          {summary && (
            <p
              className="animate-enter max-w-[52ch] type-body-lg text-pretty"
              style={order(2)}
            >
              {summary}
            </p>
          )}
        </div>
        <div
          aria-hidden
          className="animate-grow-line absolute inset-x-0 bottom-0 h-1 bg-primary-500"
        />
      </header>

      <div className="page-container grid gap-2xl py-3xl lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:py-4xl">
        <div className="order-2 flex min-w-0 flex-col gap-2xl lg:order-1">
          {description && (
            <ContentSection title="About this event">
              <RichText
                html={description}
                className="max-w-[65ch] type-body-lg text-secondary"
              />
            </ContentSection>
          )}
          {speakers.length > 0 && (
            <ContentSection title="Speakers">
              <EventSpeakers speakers={speakers} />
            </ContentSection>
          )}
          {(reportContent || reportFileUrl) && (
            <ContentSection title="How it went">
              {reportContent && (
                <RichText
                  html={reportContent}
                  className="max-w-[65ch] type-body-lg text-secondary"
                />
              )}
              {reportFileUrl && (
                <a
                  href={reportFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClassName('secondary', 'self-start')}
                >
                  <FileDown aria-hidden strokeWidth={1.5} className="size-5" />
                  Read the full report (PDF)
                </a>
              )}
            </ContentSection>
          )}
          {event.albumSlug && (
            <Reveal>
              <Link
                href={`/events/${event.slug}/gallery`}
                className="inverse-surface group relative isolate flex items-center gap-lg overflow-hidden rounded-md p-lg shadow-md"
              >
                <span aria-hidden className="absolute inset-0 -z-10 opacity-40">
                  <NetworkMotif name="frames" />
                </span>
                <IconTile
                  tone="strong"
                  className="transition-[rotate] duration-base ease-out motion-safe:group-hover:-rotate-6"
                >
                  <Images strokeWidth={1.5} />
                </IconTile>
                <span className="flex min-w-0 flex-col">
                  <span className="type-h3">View gallery</span>
                  <span className="type-body">
                    Photos and videos of this event
                  </span>
                </span>
                <ArrowRight
                  aria-hidden
                  strokeWidth={1.5}
                  className="ml-auto size-6 shrink-0 transition-[translate] duration-base ease-out motion-safe:group-hover:translate-x-1"
                />
              </Link>
            </Reveal>
          )}
          {event.participants && event.participants.length > 0 && (
            <ContentSection title="Who took part">
              <EventParticipants
                participants={event.participants}
                total={event.participantCount}
              />
            </ContentSection>
          )}
          {partners.length > 0 && (
            <ContentSection title="With the support of">
              <EventPartners partners={partners} />
            </ContentSection>
          )}
          <BackLink href="/events">All events</BackLink>
        </div>
        <EventFacts event={event} />
      </div>
    </article>
  );
}

function EventFacts({ event }: { event: PublicEvent }) {
  const { venue, isOnline, onlineUrl, status } = event;
  const when = eventWhen(event.startAt, event.endAt);
  return (
    <aside aria-label="Event details" className="order-1 lg:order-2">
      <div
        className={cn(
          CARD,
          'flex flex-col gap-lg border-t-4 border-t-primary-500 p-lg shadow-md lg:sticky lg:top-24',
        )}
      >
        <dl className="flex flex-col gap-lg">
          <Fact icon={CalendarDays} label="Date">
            {when.date}
            {when.weekday && (
              <span className="type-small text-muted">{when.weekday}</span>
            )}
          </Fact>
          <Fact icon={Clock} label="Time">
            {when.time}
            <span className="type-small text-muted">Bangladesh time</span>
          </Fact>
          {(venue || isOnline) && (
            <Fact icon={isOnline ? Video : MapPin} label="Place">
              {venue}
              {isOnline && <span>Online</span>}
            </Fact>
          )}
          {event.participantCount > 0 && (
            <Fact icon={Users} label="Took part">
              <span className="tabular-nums">
                {event.participantCount === 1
                  ? '1 person'
                  : `${event.participantCount} people`}
              </span>
            </Fact>
          )}
        </dl>
        {event.registration && (
          <RegistrationBlock
            slug={event.slug}
            registration={event.registration}
          />
        )}
        {isOnline && onlineUrl && status !== 'COMPLETED' && (
          <a
            href={onlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClassName('primary')}
          >
            Join online
            <ArrowUpRight aria-hidden strokeWidth={1.5} className="size-5" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </div>
    </aside>
  );
}

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-md">
      <dt className="contents">
        <IconTile size="sm" className="row-span-2">
          <Icon strokeWidth={1.5} />
        </IconTile>
        <span className="type-small text-muted">{label}</span>
      </dt>
      <dd className="col-start-2 flex flex-col type-body font-medium break-words text-primary">
        {children}
      </dd>
    </div>
  );
}
