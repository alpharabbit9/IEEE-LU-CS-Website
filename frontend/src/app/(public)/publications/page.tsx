import { pageMetadata } from '@/lib/seo/metadata';
import { BookMarked } from 'lucide-react';
import { EmptyList } from '@/components/shared/empty-list';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { PeopleFilters } from '@/features/members/components/public/people-filters';
import { PeoplePages } from '@/features/members/components/public/people-pages';
import { PublicationEntry } from '@/features/publications/components/public/publication-entry';
import {
  getPublicationFilters,
  getPublications,
  publicationsHref,
  readPublicationQuery,
} from '@/features/publications/public-publications';
import { codeToSlug } from '@/lib/list-query';

const LEAD = 'Papers, posters and theses by our members, ready to cite.';

export const metadata = pageMetadata({
  path: '/publications',
  title: 'Publications',
  description: LEAD,
});

/** PUB-01..05. */
export default async function PublicationsPage({
  searchParams,
}: PageProps<'/publications'>) {
  const query = readPublicationQuery(await searchParams);
  const { cursor, ...filters } = query;
  const [list, options] = await Promise.all([
    getPublications(query),
    getPublicationFilters(),
  ]);
  const hero = <PageHero title="Publications" lead={LEAD} motif="citations" />;
  if (!list || !options) {
    return (
      <>
        {hero}
        <LoadProblem>
          The publications could not be loaded. Please try again in a moment.
        </LoadProblem>
      </>
    );
  }
  const { items, total, nextCursor } = list;
  const filtered = Object.values(filters).some(Boolean);
  return (
    <>
      {hero}
      <div className="page-container flex flex-col gap-xl pb-3xl lg:pb-4xl">
        <PeopleFilters
          action="/publications"
          label="Find publications"
          selects={[
            {
              name: 'year',
              label: 'Year',
              all: 'All years',
              value: filters.year,
              options: options.years.map(String),
            },
            {
              name: 'type',
              label: 'Type',
              all: 'All types',
              value: filters.type,
              options: options.types.map(({ code, name }) => ({
                slug: codeToSlug(code),
                name,
              })),
            },
            {
              name: 'author',
              label: 'Author',
              all: 'All authors',
              value: filters.author,
              options: options.authors,
            },
          ]}
        />
        <p role="status" className="type-small text-secondary tabular-nums">
          {total === 1 ? '1 publication' : `${total} publications`}
          {filtered && ' found'}
        </p>
        {items.length === 0 ? (
          <EmptyList icon={BookMarked}>
            {filtered
              ? 'No publications match these filters.'
              : 'No publications to show yet.'}
          </EmptyList>
        ) : (
          <ul className="flex flex-col">
            {items.map((publication, index) => (
              <Reveal as="li" key={publication.slug} index={Math.min(index, 3)}>
                <PublicationEntry publication={publication} />
              </Reveal>
            ))}
          </ul>
        )}
        <PeoplePages
          firstHref={cursor && publicationsHref(filters)}
          nextHref={
            nextCursor && publicationsHref({ ...filters, cursor: nextCursor })
          }
        />
      </div>
    </>
  );
}
