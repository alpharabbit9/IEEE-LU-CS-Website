import {
  Award,
  BriefcaseBusiness,
  CalendarCheck,
  type LucideIcon,
  Trophy,
} from 'lucide-react';
import Link from 'next/link';
import { Reveal } from '@/components/shared/reveal';
import { cn } from '@/lib/utils';
import { formatDay } from '@/lib/dates';
import type { JourneyEntry } from '../../types';

/** Colour, icon and word per kind, so the colour never stands alone (design.md §9). */
const KINDS: Record<string, { icon: LucideIcon; name: string; dot: string }> = {
  POSITION: {
    icon: BriefcaseBusiness,
    name: 'Position',
    dot: 'bg-primary-500 text-on-primary',
  },
  PARTICIPATION: {
    icon: CalendarCheck,
    name: 'Event',
    dot: 'inverse-surface',
  },
  ACHIEVEMENT: {
    icon: Trophy,
    name: 'Achievement',
    dot: 'bg-success-500 text-page',
  },
  CERTIFICATE: {
    icon: Award,
    name: 'Certificate',
    dot: 'bg-primary-50 text-on-primary',
  },
};

/** MEM-07, DATA-03: one line through everything on record. It is an ordered list, so it reads the same without its looks. */
export function MemberJourney({
  entries,
  isAlumni,
  alumniSince,
}: {
  entries: JourneyEntry[];
  isAlumni: boolean;
  alumniSince: string | null;
}) {
  // A kind this page does not know yet is left out rather than shown half.
  const known = entries.filter(({ kind }) => kind in KINDS);
  if (known.length === 0) return null;
  return (
    <ol className="relative flex flex-col">
      {known.map((entry) => (
        <Step
          key={`${entry.kind}-${entry.date}-${entry.title}`}
          entry={entry}
        />
      ))}
      <li className="flex items-center gap-md">
        <span aria-hidden className="flex w-10 shrink-0 justify-center">
          <span className="size-4 rounded-pill border-2 border-border-strong bg-page" />
        </span>
        <span className="type-body font-medium text-primary">
          {!isAlumni
            ? 'Present'
            : alumniSince
              ? `Alumni since ${alumniSince.slice(0, 4)}`
              : 'Alumni'}
        </span>
      </li>
    </ol>
  );
}

function Step({ entry }: { entry: JourneyEntry }) {
  const { kind, date, endDate, title, details, eventSlug } = entry;
  const { icon: Icon, name, dot } = KINDS[kind];
  return (
    <Reveal as="li" className="relative flex gap-md pb-xl">
      <span
        aria-hidden
        className="absolute top-10 bottom-0 left-5 w-px -translate-x-1/2 bg-border"
      />
      <span
        aria-hidden
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-pill',
          dot,
        )}
      >
        <Icon strokeWidth={1.5} className="size-5" />
      </span>
      <div className="flex min-w-0 flex-col gap-xs pt-xs">
        <p className="type-small text-secondary tabular-nums">
          {name} · <time dateTime={date}>{formatDay(date)}</time>
          {endDate && (
            <>
              {' to '}
              <time dateTime={endDate}>{formatDay(endDate)}</time>
            </>
          )}
        </p>
        <p className="type-h4 break-words text-primary">
          {eventSlug ? (
            <Link
              href={`/events/${eventSlug}`}
              className="decoration-primary-500 underline-offset-4 hover:underline"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </p>
        {details.length > 0 && (
          <p className="type-small text-secondary">{details.join(', ')}</p>
        )}
      </div>
    </Reveal>
  );
}
