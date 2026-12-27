import Link from 'next/link';
import { formatDay } from '@/lib/dates';
import type { PublicPosition } from '../../types';

/** Every position with its session, latest first, and what the work was. */
export function PositionHistory({
  positions,
}: {
  positions: PublicPosition[];
}) {
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {positions.map((position) => {
        const { title, team, session, startDate, endDate } = position;
        return (
          <li
            key={`${title}-${session}-${startDate}`}
            className="flex flex-col gap-xs py-md"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-md">
              <h3 className="type-h4 text-primary">
                {team ? `${title}, ${team}` : title}
              </h3>
              <Link
                href={`/team/${session}`}
                className="type-small font-medium text-primary tabular-nums underline decoration-primary-500 underline-offset-4 hover:decoration-2"
              >
                <span className="sr-only">Committee </span>
                {session}
              </Link>
            </div>
            <p className="type-small text-secondary tabular-nums">
              {formatDay(startDate)} to{' '}
              {endDate ? formatDay(endDate) : 'present'}
            </p>
            {position.description && (
              <p className="max-w-[65ch] type-body break-words text-secondary">
                {position.description}
              </p>
            )}
            {position.responsibilities && (
              <p className="max-w-[65ch] type-body break-words whitespace-pre-wrap text-secondary">
                {position.responsibilities}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
