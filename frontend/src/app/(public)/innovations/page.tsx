import { pageMetadata } from '@/lib/seo/metadata';
import { Lightbulb } from 'lucide-react';
import { EmptyList } from '@/components/shared/empty-list';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { PeopleFilters } from '@/features/members/components/public/people-filters';
import { PeoplePages } from '@/features/members/components/public/people-pages';
import { ProjectCard } from '@/features/projects/components/public/project-card';
import {
  getProjectFilters,
  getProjects,
  projectsHref,
  readProjectQuery,
} from '@/features/projects/public-projects';

const LEAD =
  'What our members build, from a sensor in the river to a model on a phone.';

export const metadata = pageMetadata({
  path: '/innovations',
  title: 'Innovations',
  description: LEAD,
});

/** INN-01..03. */
export default async function InnovationsPage({
  searchParams,
}: PageProps<'/innovations'>) {
  const query = readProjectQuery(await searchParams);
  const { cursor, ...filters } = query;
  const [list, options] = await Promise.all([
    getProjects(query),
    getProjectFilters(),
  ]);
  const hero = <PageHero title="Innovations" lead={LEAD} motif="circuit" />;
  if (!list || !options) {
    return (
      <>
        {hero}
        <LoadProblem>
          The projects could not be loaded. Please try again in a moment.
        </LoadProblem>
      </>
    );
  }
  const { items, total, nextCursor } = list;
  const filtered = Object.values(filters).some(Boolean);
  // The latest project leads the first page; a filtered list is for scanning.
  const leads = !filtered && !cursor && items.length > 2;
  return (
    <>
      {hero}
      <div className="page-container flex flex-col gap-xl pb-3xl lg:pb-4xl">
        <PeopleFilters
          action="/innovations"
          label="Find projects"
          selects={[
            {
              name: 'category',
              label: 'Category',
              all: 'All categories',
              value: filters.category,
              options: options.categories,
            },
            {
              name: 'year',
              label: 'Year',
              all: 'All years',
              value: filters.year,
              options: options.years.map(String),
            },
            {
              name: 'member',
              label: 'Member',
              all: 'All members',
              value: filters.member,
              options: options.members,
            },
          ]}
        />
        <p role="status" className="type-small text-secondary tabular-nums">
          {total === 1 ? '1 project' : `${total} projects`}
          {filtered && ' found'}
        </p>
        {items.length === 0 ? (
          <EmptyList icon={Lightbulb}>
            {filtered
              ? 'No projects match these filters.'
              : 'No projects to show yet.'}
          </EmptyList>
        ) : (
          <ul className="grid gap-lg md:grid-cols-2">
            {items.map((project, index) => (
              <Reveal
                as="li"
                key={project.slug}
                index={index % 2}
                className={
                  leads && index === 0
                    ? 'flex min-w-0 md:col-span-2'
                    : 'flex min-w-0'
                }
              >
                <ProjectCard project={project} isWide={leads && index === 0} />
              </Reveal>
            ))}
          </ul>
        )}
        <PeoplePages
          firstHref={cursor && projectsHref(filters)}
          nextHref={
            nextCursor && projectsHref({ ...filters, cursor: nextCursor })
          }
        />
      </div>
    </>
  );
}
