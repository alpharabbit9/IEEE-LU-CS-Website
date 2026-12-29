import Link from 'next/link';
import { Photo } from '@/components/shared/photo';
import type { PostCardData } from '@/features/posts/types';
import { formatDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { SectionHeading } from './section-heading';

/** HOME-07: the latest approved post, large, and the ones before it as a list to read. */
export function RecentPosts({ posts }: { posts: PostCardData[] }) {
  if (posts.length === 0) return null;
  const [first, ...rest] = posts;
  return (
    <section className="page-container flex flex-col gap-xl lg:gap-2xl">
      <SectionHeading
        title="Written by members"
        links={[{ href: '/posts', label: 'All posts' }]}
      />
      <div
        className={cn(
          'grid gap-2xl lg:gap-3xl',
          rest.length > 0 && 'lg:grid-cols-2',
        )}
      >
        <PostEntry post={first} isLead />
        {rest.length > 0 && (
          <ul className="flex flex-col gap-xl lg:gap-2xl">
            {rest.map((post) => (
              <li key={post.slug}>
                <PostEntry post={post} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function PostEntry({
  post,
  isLead = false,
}: {
  post: PostCardData;
  isLead?: boolean;
}) {
  const { slug, title, excerpt, type, coverUrl, author, publishedAt } = post;
  return (
    <article className="group relative flex min-w-0 flex-col gap-md">
      {isLead && coverUrl && (
        <div className="relative aspect-video overflow-hidden rounded-sm bg-border">
          <Photo src={coverUrl} sizes="(min-width: 64rem) 48vw, 95vw" />
        </div>
      )}
      <h3
        className={cn(
          'text-balance break-words text-primary',
          isLead ? 'type-h1' : 'type-h2',
        )}
      >
        <Link
          href={`/posts/${slug}`}
          className="decoration-primary-500 decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0"
        >
          {title}
        </Link>
      </h3>
      <p className="line-clamp-2 max-w-[64ch] type-body-lg break-words lg:line-clamp-3 text-pretty text-secondary">
        {excerpt}
      </p>
      <p className="type-body text-secondary">
        {type.name} by {author.fullName},{' '}
        <time dateTime={publishedAt} className="whitespace-nowrap">
          {formatDate(publishedAt)}
        </time>
      </p>
    </article>
  );
}
