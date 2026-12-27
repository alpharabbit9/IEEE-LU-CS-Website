import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Reveal } from '@/components/shared/reveal';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { MemberAvatar } from '@/features/members/components/member-avatar';
import { PersonCard } from '@/features/members/components/public/member-card';
import { cn } from '@/lib/utils';
import type { CommitteeMember } from '../../types';

/** MEM-04, MEM-16: one row per level of the position titles; the first row leads the page. */
export function CommitteeMembers({ members }: { members: CommitteeMember[] }) {
  const levels = [...new Set(members.map(({ level }) => level))];
  return (
    <div className="flex flex-col gap-xl">
      {levels.map((level, row) => {
        const people = members.filter((member) => member.level === level);
        const isLead = row === 0 && people.length <= 2;
        return (
          <ul
            key={level}
            className={cn(
              'grid gap-md lg:gap-lg',
              isLead
                ? 'lg:grid-cols-2'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
            )}
          >
            {people.map((member, index) => (
              <Reveal
                as="li"
                key={`${member.name}-${member.title}`}
                index={index % 4}
                className="flex min-w-0"
              >
                {isLead ? <Lead member={member} /> : <Seat member={member} />}
              </Reveal>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

export function Seat({ member }: { member: CommitteeMember }) {
  const { name, slug, photoUrl, title, team } = member;
  return (
    <PersonCard
      href={slug && `/members/${slug}`}
      name={name}
      photoUrl={photoUrl}
    >
      <span className="type-small font-medium text-primary">{title}</span>
      {team && <span className="type-small text-secondary">{team}</span>}
    </PersonCard>
  );
}

function Lead({ member }: { member: CommitteeMember }) {
  const { name, slug, photoUrl, title, team } = member;
  const content = (
    <>
      <span className="block w-2/5 shrink-0 overflow-hidden">
        <MemberAvatar
          name={name}
          photoUrl={photoUrl}
          priority
          sizes="(min-width: 64rem) 264px, 40vw"
          className="aspect-square size-full type-display transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-105"
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-xs p-md sm:p-lg">
        <span className="type-body font-medium text-primary">{title}</span>
        <span className="type-h2 break-words text-primary">{name}</span>
        {team && <span className="type-body text-secondary">{team}</span>}
        {slug && (
          <span className="mt-sm flex items-center gap-xs type-small font-medium text-primary">
            View profile
            <ArrowRight
              aria-hidden
              strokeWidth={1.5}
              className="size-4 transition-[translate] duration-base ease-out motion-safe:group-hover:translate-x-1"
            />
          </span>
        )}
      </span>
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1 bg-primary-500"
      />
    </>
  );
  const surface = cn(CARD, 'relative flex flex-1 overflow-hidden');
  return slug ? (
    <Link href={`/members/${slug}`} className={cn('group', surface, CARD_LINK)}>
      {content}
    </Link>
  ) : (
    <div className={surface}>{content}</div>
  );
}
