import { EmptyList } from '@/components/shared/empty-list';
import { pageMetadata } from '@/lib/seo/metadata';
import { Trophy } from 'lucide-react';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { AchievementCard } from '@/features/achievements/components/public/achievement-card';
import {
  achievementsHref,
  getAchievementFilters,
  getAchievements,
  readAchievementQuery,
} from '@/features/achievements/public-achievements';
import { PeopleFilters } from '@/features/members/components/public/people-filters';
import { PeoplePages } from '@/features/members/components/public/people-pages';

const LEAD =
  'Prizes, papers and first places. What our members did, in their own words.';

export const metadata = pageMetadata({
  path: '/achievements',
  title: 'Achievements',
  description: LEAD,
});

/** ACH-03. */
export default async function AchievementsPage({
  searchParams,
}: PageProps<'/achievements'>) {
  const query = readAchievementQuery(await searchParams);
  const { cursor, ...filters } = query;
  const [list, options] = await Promise.all([
    getAchievements(query),
    getAchievementFilters(),
  ]);
  const hero = <PageHero title="Achievements" lead={LEAD} motif="podium" />;
  if (!list || !options) {
    return (
      <>
        {hero}
        <LoadProblem>
          The achievements could not be loaded. Please try again in a moment.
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
          action="/achievements"
          label="Find achievements"
          selects={[
            {
              name: 'year',
              label: 'Year',
              all: 'All years',
              value: filters.year,
              options: options.years.map(String),
            },
            {
              name: 'category',
              label: 'Category',
              all: 'All categories',
              value: filters.category,
              options: options.categories,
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
          {total === 1 ? '1 achievement' : `${total} achievements`}
          {filtered && ' found'}
        </p>
        {items.length > 0 ? (
          <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
            {items.map((achievement, index) => (
              <Reveal
                as="li"
                key={achievement.id}
                index={index % 3}
                className="flex min-w-0"
              >
                <AchievementCard achievement={achievement} />
              </Reveal>
            ))}
          </ul>
        ) : (
          <EmptyList icon={Trophy}>
            {filtered
              ? 'No achievements match these filters.'
              : 'No achievements to show yet.'}
          </EmptyList>
        )}
        <PeoplePages
          firstHref={cursor && achievementsHref(filters)}
          nextHref={
            nextCursor && achievementsHref({ ...filters, cursor: nextCursor })
          }
        />
      </div>
    </>
  );
}
