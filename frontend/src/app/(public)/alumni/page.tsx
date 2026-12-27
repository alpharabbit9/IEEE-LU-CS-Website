import { EmptyList } from '@/components/shared/empty-list';
import { pageMetadata } from '@/lib/seo/metadata';
import { GraduationCap } from 'lucide-react';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { PersonCard } from '@/features/members/components/public/member-card';
import { PeopleFilters } from '@/features/members/components/public/people-filters';
import { PeoplePages } from '@/features/members/components/public/people-pages';
import { yearsActive } from '@/features/members/member-text';
import {
  alumniHref,
  getAlumni,
  readAlumniQuery,
} from '@/features/members/public-members';
import type { AlumniCard } from '@/features/members/types';

const LEAD =
  'They built the chapter before us. Every profile stays, with everything they did here.';

export const metadata = pageMetadata({
  path: '/alumni',
  title: 'Alumni',
  description: LEAD,
});

/** ALU-04, ALU-05. */
export default async function AlumniPage({
  searchParams,
}: PageProps<'/alumni'>) {
  const query = readAlumniQuery(await searchParams);
  const data = await getAlumni(query);
  const { cursor, ...filters } = query;
  const filtered = Object.values(filters).some(Boolean);
  if (!data) {
    return (
      <>
        <PageHero title="Alumni" lead={LEAD} motif="tree" />
        <LoadProblem>
          The alumni could not be loaded. Please try again in a moment.
        </LoadProblem>
      </>
    );
  }
  const { items, total, nextCursor } = data.alumni;
  return (
    <>
      <PageHero title="Alumni" lead={LEAD} motif="tree" />
      <div className="page-container flex flex-col gap-xl pb-3xl lg:pb-4xl">
        <PeopleFilters
          action="/alumni"
          label="Find alumni"
          search={query.search}
          selects={[
            {
              name: 'session',
              label: 'Session',
              all: 'All sessions',
              value: query.session,
              options: data.filters.sessions,
            },
            {
              name: 'position',
              label: 'Position',
              all: 'All positions',
              value: query.position,
              options: data.filters.positions,
            },
          ]}
        />
        <p role="status" className="type-small text-secondary tabular-nums">
          {total === 1 ? '1 alumni member' : `${total} alumni members`}
          {filtered && ' found'}
        </p>
        {items.length > 0 ? (
          <ul className="grid grid-cols-2 gap-md sm:grid-cols-3 lg:grid-cols-4 lg:gap-lg">
            {items.map((person, index) => (
              <Reveal
                as="li"
                key={person.slug}
                index={index % 4}
                className="flex min-w-0"
              >
                <Alumnus person={person} />
              </Reveal>
            ))}
          </ul>
        ) : (
          <EmptyList icon={GraduationCap}>
            {filtered
              ? 'No alumni match this search.'
              : 'No alumni to show yet.'}
          </EmptyList>
        )}
        <PeoplePages
          firstHref={cursor && alumniHref(filters)}
          nextHref={
            nextCursor && alumniHref({ ...filters, cursor: nextCursor })
          }
        />
      </div>
    </>
  );
}

function Alumnus({ person }: { person: AlumniCard }) {
  const years = yearsActive(person);
  return (
    <PersonCard
      href={`/members/${person.slug}`}
      name={person.fullName}
      photoUrl={person.photoUrl}
    >
      {person.positions.map(({ title, session, startDate }) => (
        <span
          key={`${title}-${startDate}`}
          className="type-small text-secondary tabular-nums"
        >
          <span className="font-medium text-primary">{title}</span>, {session}
        </span>
      ))}
      {years && (
        <span className="type-small text-muted tabular-nums">{years}</span>
      )}
    </PersonCard>
  );
}
