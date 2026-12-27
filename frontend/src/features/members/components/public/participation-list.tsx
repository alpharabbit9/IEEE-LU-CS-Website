import {
  ClipboardList,
  Gavel,
  HandHelping,
  Lightbulb,
  type LucideIcon,
  Mic,
  Ticket,
  UserCheck,
} from 'lucide-react';
import Link from 'next/link';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { eventWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { PublicParticipation } from '../../types';

/** One icon per participation role (design.md §7); a role added later gets the last one. */
const ICONS: Record<string, LucideIcon> = {
  PARTICIPANT: Ticket,
  VOLUNTEER: HandHelping,
  ORGANIZER: ClipboardList,
  SPEAKER: Mic,
  MENTOR: Lightbulb,
  JUDGE: Gavel,
};

/** MEM-10: every event, with the roles the member had there. */
export function ParticipationList({
  participations,
}: {
  participations: PublicParticipation[];
}) {
  return (
    <ul className="grid gap-sm">
      {participations.map(({ slug, title, startAt, roles }) => (
        <li key={slug}>
          <Link
            href={`/events/${slug}`}
            className={cn(
              CARD,
              CARD_LINK,
              'group flex flex-col gap-sm p-md sm:flex-row sm:items-center sm:justify-between',
            )}
          >
            <span className="flex min-w-0 flex-col">
              <span className="type-body font-medium break-words text-primary decoration-primary-500 underline-offset-4 group-hover:underline">
                {title}
              </span>
              <span className="type-small text-secondary tabular-nums">
                {eventWhen(startAt, startAt).date}
              </span>
            </span>
            <span className="flex flex-wrap gap-x-md gap-y-xs">
              {roles.map(({ code, name }) => {
                const Icon = ICONS[code] ?? UserCheck;
                return (
                  <span
                    key={code}
                    className="flex items-center gap-xs type-small text-secondary"
                  >
                    <Icon aria-hidden strokeWidth={1.5} className="size-4" />
                    {name}
                  </span>
                );
              })}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
