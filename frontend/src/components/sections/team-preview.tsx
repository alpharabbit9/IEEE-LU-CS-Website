import { Reveal } from '@/components/shared/reveal';
import { Seat } from '@/features/organization/components/public/committee-members';
import type { Committee } from '@/features/organization/types';
import { SectionHeading } from './section-heading';

const MAX = 4;

/** HOME-06: the first people of the current committee in one row. Without a committee it is not there. */
export function TeamPreview({ committee }: { committee: Committee }) {
  const { members, session } = committee;
  if (members.length === 0) return null;
  return (
    <section className="page-container flex flex-col gap-xl">
      <SectionHeading
        title="Our team"
        lead={`The committee of ${session}`}
        links={[{ href: '/team', label: 'Meet the whole team' }]}
      />
      <ul className="grid grid-cols-2 gap-md lg:grid-cols-4 lg:gap-lg">
        {members.slice(0, MAX).map((member, index) => (
          <Reveal
            as="li"
            key={`${member.name}-${member.title}`}
            index={index}
            className="flex min-w-0"
          >
            <Seat member={member} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
