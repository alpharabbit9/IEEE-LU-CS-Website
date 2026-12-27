import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Byline as Author } from '../types';
import { MemberAvatar } from './member-avatar';

/** Who made something, linked to their profile while they have one (SUB-06). */
export function Byline({
  author,
  children,
}: {
  author: Author;
  /** A second line: a date, a role. */
  children?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-sm">
      <MemberAvatar
        name={author.fullName}
        photoUrl={author.photoUrl}
        sizes="40px"
        className="size-10 rounded-pill type-small"
      />
      <div className="flex min-w-0 flex-col">
        {author.slug ? (
          <Link
            href={`/members/${author.slug}`}
            // Above a card's own stretched link.
            className="relative z-10 truncate type-body font-medium text-primary decoration-primary-500 underline-offset-4 hover:underline"
          >
            {author.fullName}
          </Link>
        ) : (
          <span className="truncate type-body font-medium text-primary">
            {author.fullName}
          </span>
        )}
        {children}
      </div>
    </div>
  );
}
