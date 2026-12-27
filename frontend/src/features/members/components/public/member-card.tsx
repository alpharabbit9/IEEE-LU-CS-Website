import Link from 'next/link';
import type { ReactNode } from 'react';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { placeText } from '../../member-text';
import type { MemberCard as Member } from '../../types';
import { MemberAvatar } from '../member-avatar';

interface PersonCardProps {
  /** Null for someone without a public profile: the same card, but not a link. */
  href: string | null;
  name: string;
  photoUrl: string | null;
  children?: ReactNode;
}

const SURFACE = cn(CARD, 'relative flex flex-1 flex-col overflow-hidden');

/** MEM-01, MEM-04, ALU-04. The whole card is one link; the photo eases in on hover. */
export function PersonCard({
  href,
  name,
  photoUrl,
  children,
}: PersonCardProps) {
  const content = (
    <>
      <span className="block overflow-hidden">
        <MemberAvatar
          name={name}
          photoUrl={photoUrl}
          sizes="(min-width: 64rem) 264px, (min-width: 40rem) 30vw, 45vw"
          className="aspect-square w-full type-display transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-105"
        />
      </span>
      <span
        aria-hidden
        className="h-1 origin-left scale-x-0 bg-primary-500 transition-[scale] duration-slow ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
      <span className="flex flex-col gap-xs p-md">
        <span className="type-h4 break-words text-primary">{name}</span>
        {children}
      </span>
    </>
  );
  if (!href) return <div className={SURFACE}>{content}</div>;
  return (
    <Link href={href} className={cn('group', SURFACE, CARD_LINK)}>
      {content}
    </Link>
  );
}

export function MemberCard({
  member,
  role,
}: {
  member: Member;
  /** The position they hold now. */
  role?: string;
}) {
  const place = placeText(member.department, member.batch);
  return (
    <PersonCard
      href={`/members/${member.slug}`}
      name={member.fullName}
      photoUrl={member.photoUrl}
    >
      {role && (
        <span className="type-small font-medium text-primary">{role}</span>
      )}
      {place && <span className="type-small text-secondary">{place}</span>}
    </PersonCard>
  );
}
