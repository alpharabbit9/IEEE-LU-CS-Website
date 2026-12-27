import Link from 'next/link';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { MemberAvatar } from '@/features/members/components/member-avatar';
import { cn } from '@/lib/utils';
import type { PublicParticipant } from '../../types';

/** EVT-12: members with a public profile. Everyone else is only part of the number. */
export function EventParticipants({
  participants,
  total,
}: {
  participants: PublicParticipant[];
  total: number;
}) {
  const others = total - participants.length;
  return (
    <div className="flex flex-col gap-md">
      <ul className="grid gap-sm sm:grid-cols-2">
        {participants.map(({ slug, fullName, photoUrl, roles }) => (
          <li key={slug}>
            <Link
              href={`/members/${slug}`}
              className={cn(
                CARD,
                CARD_LINK,
                'group flex items-center gap-md p-sm',
              )}
            >
              <MemberAvatar
                name={fullName}
                photoUrl={photoUrl}
                sizes="48px"
                className="size-12 rounded-sm type-body"
              />
              <span className="flex min-w-0 flex-col">
                <span className="type-body font-medium break-words text-primary decoration-primary-500 underline-offset-4 group-hover:underline">
                  {fullName}
                </span>
                <span className="type-small text-secondary">
                  {roles.map(({ name }) => name).join(', ')}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {others > 0 && (
        <p className="type-body text-muted tabular-nums">
          {others === 1 ? 'And 1 more person.' : `And ${others} more people.`}
        </p>
      )}
    </div>
  );
}
