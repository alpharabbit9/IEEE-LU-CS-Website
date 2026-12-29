import Link from 'next/link';
import { MemberAvatar } from '@/features/members/components/member-avatar';
import type { Committee, CommitteeMember } from '@/features/organization/types';
import { SectionHeading } from './section-heading';

const MAX = 4;

/** HOME-06: the first people of the current committee in one row. Without a committee it is not there. */
export function TeamPreview({ committee }: { committee: Committee }) {
  const { members, session } = committee;
  if (members.length === 0) return null;
  return (
    <section className="page-container flex flex-col gap-xl lg:gap-2xl">
      <SectionHeading
        title="Our team"
        lead={`The committee of ${session}`}
        links={[{ href: '/team', label: 'Everyone on the committee' }]}
      />
      <ul className="grid grid-cols-2 gap-x-md gap-y-xl lg:grid-cols-4 lg:gap-x-xl">
        {members.slice(0, MAX).map((member) => (
          <li key={`${member.name}-${member.title}`} className="min-w-0">
            <Person member={member} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Person({ member }: { member: CommitteeMember }) {
  const { name, slug, photoUrl, title } = member;
  const content = (
    <>
      <MemberAvatar
        name={name}
        photoUrl={photoUrl}
        sizes="(min-width: 64rem) 24vw, 46vw"
        className="aspect-square w-full rounded-sm type-display"
      />
      <span className="flex flex-col">
        <span className="type-h3 break-words text-primary decoration-primary-500 decoration-2 underline-offset-4 group-hover:underline">
          {name}
        </span>
        <span className="type-body text-secondary">{title}</span>
      </span>
    </>
  );
  return slug ? (
    <Link href={`/members/${slug}`} className="group flex flex-col gap-md">
      {content}
    </Link>
  ) : (
    <div className="flex flex-col gap-md">{content}</div>
  );
}
