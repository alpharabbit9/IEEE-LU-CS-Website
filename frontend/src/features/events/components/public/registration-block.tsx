import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonClassName } from '@/components/ui/button';
import { eventWhen } from '@/lib/dates';
import type { PublicRegistration } from '../../types';
import { RegistrationStatusBadge } from '../registration-status-badge';

const moment = (iso: string) => {
  const { date, time } = eventWhen(iso, iso);
  return `${date}, ${time.split(' to ')[0]}`;
};

/** One sentence on where registration stands. */
export function registrationText(registration: PublicRegistration): string {
  switch (registration.status) {
    case 'COMING_SOON':
      return `Registration opens on ${moment(registration.openAt!)}.`;
    case 'OPEN':
      return `Open until ${moment(registration.closeAt)}.`;
    case 'FULL':
      return 'Every place is taken.';
    case 'CLOSED':
      return 'Registration for this event is over.';
  }
}

/** EVT-11: the state of the registration beside the facts of an event. */
export function RegistrationBlock({
  slug,
  registration,
}: {
  slug: string;
  registration: PublicRegistration;
}) {
  const { status, capacity, placesLeft } = registration;
  return (
    <div className="flex flex-col items-start gap-md border-t border-border pt-lg">
      <RegistrationStatusBadge status={status} />
      <p className="type-body text-secondary">
        {registrationText(registration)}
      </p>
      {capacity !== null && placesLeft !== null && status !== 'CLOSED' && (
        <PlacesMeter capacity={capacity} placesLeft={placesLeft} />
      )}
      {status === 'OPEN' && (
        <Link
          href={`/events/${slug}/register`}
          className={buttonClassName('primary', 'group w-full')}
        >
          Register
          <ArrowRight
            aria-hidden
            strokeWidth={1.5}
            className="size-5 transition-transform duration-base ease-out motion-safe:group-hover:translate-x-1"
          />
        </Link>
      )}
    </div>
  );
}

function PlacesMeter({
  capacity,
  placesLeft,
}: {
  capacity: number;
  placesLeft: number;
}) {
  const taken = Math.min(100, ((capacity - placesLeft) / capacity) * 100);
  return (
    <div className="flex w-full flex-col gap-xs">
      <div aria-hidden className="h-2 overflow-hidden rounded-pill bg-border">
        <div
          className="animate-grow-line h-full rounded-pill bg-primary-500"
          style={{ width: `${taken}%` }}
        />
      </div>
      <p className="type-small text-muted tabular-nums">
        {placesLeft} of {capacity} places left
      </p>
    </div>
  );
}
