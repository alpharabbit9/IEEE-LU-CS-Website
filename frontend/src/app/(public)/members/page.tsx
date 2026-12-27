import { EmptyList } from '@/components/shared/empty-list';
import { pageMetadata } from '@/lib/seo/metadata';
import { Users } from 'lucide-react';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { PeopleFilters } from '@/features/members/components/public/people-filters';
import { PeoplePages } from '@/features/members/components/public/people-pages';
import { MemberCard } from '@/features/members/components/public/member-card';
import {
  directoryHref,
  getDirectory,
  readDirectoryQuery,
} from '@/features/members/public-members';

const LEAD = 'The people who make up the chapter today.';

export const metadata = pageMetadata({
  path: '/members',
  title: 'Members',
  description: LEAD,
});

/** MEM-01, MEM-02, MEM-03. */
export default async function MembersPage({
  searchParams,
}: PageProps<'/members'>) {
  const query = readDirectoryQuery(await searchParams);
  const data = await getDirectory(query);
  const { cursor, ...filters } = query;
  const filtered = Object.values(filters).some(Boolean);

  return (
    <>
      <PageHero title="Members" lead={LEAD} motif="circles" />
      {data ? (
        <div className="page-container flex flex-col gap-xl pb-3xl lg:pb-4xl">
          <PeopleFilters
            action="/members"
            label="Find members"
            search={query.search}
            selects={[
              {
                name: 'position',
                label: 'Position',
                all: 'All positions',
                value: query.position,
                options: data.filters.positions,
              },
              {
                name: 'team',
                label: 'Team',
                all: 'All teams',
                value: query.team,
                options: data.filters.teams,
              },
              {
                name: 'department',
                label: 'Department',
                all: 'All departments',
                value: query.department,
                options: data.filters.departments,
              },
              {
                name: 'batch',
                label: 'Batch',
                all: 'All batches',
                value: query.batch,
                options: data.filters.batches,
              },
            ]}
          />
          <p role="status" className="type-small text-secondary">
            {data.directory.total === 1
              ? '1 member'
              : `${data.directory.total} members`}
            {filtered && ' found'}
          </p>
          {data.directory.items.length > 0 ? (
            <ul className="grid grid-cols-2 gap-md sm:grid-cols-3 lg:grid-cols-4 lg:gap-lg">
              {data.directory.items.map((member, index) => (
                <Reveal
                  as="li"
                  key={member.slug}
                  index={index % 4}
                  className="flex min-w-0"
                >
                  <MemberCard
                    member={member}
                    role={member.positions[0]?.title}
                  />
                </Reveal>
              ))}
            </ul>
          ) : (
            <EmptyList icon={Users}>
              {filtered
                ? 'No members match this search.'
                : 'No members to show yet.'}
            </EmptyList>
          )}
          <PeoplePages
            firstHref={cursor && directoryHref(filters)}
            nextHref={
              data.directory.nextCursor &&
              directoryHref({ ...filters, cursor: data.directory.nextCursor })
            }
          />
        </div>
      ) : (
        <LoadProblem>
          The directory could not be loaded. Please try again in a moment.
        </LoadProblem>
      )}
    </>
  );
}
