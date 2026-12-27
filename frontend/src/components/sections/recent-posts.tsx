import { Reveal } from '@/components/shared/reveal';
import { PostCard } from '@/features/posts/components/public/post-card';
import type { PostCardData } from '@/features/posts/types';
import { SectionHeading } from './section-heading';

/** HOME-07: the latest approved posts. */
export function RecentPosts({ posts }: { posts: PostCardData[] }) {
  if (posts.length === 0) return null;
  return (
    <section className="page-container flex flex-col gap-xl">
      <SectionHeading
        title="From our members"
        lead="What they built, read and learned"
        links={[{ href: '/posts', label: 'All posts' }]}
      />
      <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, index) => (
          <Reveal
            as="li"
            key={post.slug}
            index={index}
            className="flex min-w-0 sm:last:odd:col-span-2 lg:last:odd:col-span-1"
          >
            <PostCard post={post} headingLevel="h3" />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
