import { pageMetadata } from '@/lib/seo/metadata';
import { FileText } from 'lucide-react';
import { EmptyList } from '@/components/shared/empty-list';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { PeopleFilters } from '@/features/members/components/public/people-filters';
import { PeoplePages } from '@/features/members/components/public/people-pages';
import { PostCard } from '@/features/posts/components/public/post-card';
import {
  getPostFilters,
  getPosts,
  postsHref,
  readPostQuery,
  typeSlug,
} from '@/features/posts/public-posts';

const LEAD = 'Articles, reports and lessons learned, written by our members.';

export const metadata = pageMetadata({
  path: '/posts',
  title: 'Posts',
  description: LEAD,
});

/** POST-01, SUB-06. */
export default async function PostsPage({ searchParams }: PageProps<'/posts'>) {
  const query = readPostQuery(await searchParams);
  const { cursor, ...filters } = query;
  const [list, options] = await Promise.all([
    getPosts(query),
    getPostFilters(),
  ]);
  const hero = <PageHero title="Posts" lead={LEAD} motif="pages" />;
  if (!list || !options) {
    return (
      <>
        {hero}
        <LoadProblem>
          The posts could not be loaded. Please try again in a moment.
        </LoadProblem>
      </>
    );
  }
  const { items, total, nextCursor } = list;
  const filtered = Object.values(filters).some(Boolean);
  // The latest post leads the first page; a filtered list is for scanning.
  const lead = !filtered && !cursor && items.length > 3 ? items[0] : null;
  const rest = lead ? items.slice(1) : items;
  return (
    <>
      {hero}
      <div className="page-container flex flex-col gap-xl pb-3xl lg:pb-4xl">
        <PeopleFilters
          action="/posts"
          label="Find posts"
          selects={[
            {
              name: 'type',
              label: 'Type',
              all: 'All types',
              value: filters.type,
              options: options.types.map(({ code, name }) => ({
                slug: typeSlug(code),
                name,
              })),
            },
            {
              name: 'tag',
              label: 'Tag',
              all: 'All tags',
              value: filters.tag,
              options: options.tags,
            },
          ]}
        />
        <p role="status" className="type-small text-secondary tabular-nums">
          {total === 1 ? '1 post' : `${total} posts`}
          {filtered && ' found'}
        </p>
        {items.length === 0 && (
          <EmptyList icon={FileText}>
            {filtered
              ? 'No posts match these filters.'
              : 'No posts to show yet.'}
          </EmptyList>
        )}
        {lead && (
          <div className="flex">
            <PostCard post={lead} isWide />
          </div>
        )}
        {rest.length > 0 && (
          <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((post, index) => (
              <Reveal
                as="li"
                key={post.slug}
                index={index % 3}
                className="flex min-w-0"
              >
                <PostCard post={post} />
              </Reveal>
            ))}
          </ul>
        )}
        <PeoplePages
          firstHref={cursor && postsHref(filters)}
          nextHref={nextCursor && postsHref({ ...filters, cursor: nextCursor })}
        />
      </div>
    </>
  );
}
