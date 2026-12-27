import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { CARD } from '@/components/ui/card';
import { MemberAvatar } from '@/features/members/components/member-avatar';
import { cn } from '@/lib/utils';
import type { PublicSpeaker } from '../../types';

const LINK =
  'type-body font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2';

/** EVT-08. A member links to their profile here, a guest to the page they gave. */
export function EventSpeakers({ speakers }: { speakers: PublicSpeaker[] }) {
  return (
    <ul className="grid gap-md sm:grid-cols-2">
      {speakers.map((speaker, index) => {
        const { name, designation, memberSlug, profileUrl } = speaker;
        return (
          <li
            // Two guests may share a name, and the list never reorders on screen.
            key={index}
            className={cn(CARD, 'flex items-center gap-md p-md')}
          >
            <MemberAvatar
              name={name}
              photoUrl={speaker.photoUrl}
              sizes="80px"
              className="size-20 rounded-sm type-h3"
            />
            <div className="flex min-w-0 flex-col gap-xs">
              {memberSlug ? (
                <Link href={`/members/${memberSlug}`} className={LINK}>
                  {name}
                </Link>
              ) : profileUrl ? (
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK}
                >
                  {name}
                  <ArrowUpRight
                    aria-hidden
                    strokeWidth={1.5}
                    className="ml-xs inline size-4"
                  />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : (
                <span className="type-body font-medium text-primary">
                  {name}
                </span>
              )}
              {designation && (
                <span className="type-small text-secondary">{designation}</span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
