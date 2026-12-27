import Link from 'next/link';
import { CoverImage } from '@/components/shared/cover-image';
import { Badge } from '@/components/ui/badge';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { Byline } from '@/features/members/components/byline';
import { formatDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { PostTypeIcon } from '../../type-icon';
import type { PostCardData } from '../../types';

/** HOME-07, POST-01. The title's link covers the card; the author's stays its own. */
export function PostCard({
  post,
  headingLevel: Heading = 'h2',
  isWide = false,
}: {
  post: PostCardData;
  headingLevel?: 'h2' | 'h3';
  /** Picture beside the text on large screens: for the first post of a page. */
  isWide?: boolean;
}) {
  return (
    <article
      className={cn(
        CARD,
        CARD_LINK,
        'group relative flex flex-1 flex-col overflow-hidden',
        isWide && 'lg:flex-row',
      )}
    >
      <div
        className={cn(
          'relative aspect-video overflow-hidden',
          isWide && 'lg:aspect-auto lg:min-h-80 lg:w-3/5',
        )}
      >
        <CoverImage
          url={post.coverUrl}
          motif="pages"
          icon={<PostTypeIcon code={post.type.code} className="size-6" />}
          priority={isWide}
          sizes={
            isWide
              ? '(min-width: 64rem) 700px, 90vw'
              : '(min-width: 64rem) 368px, (min-width: 40rem) 45vw, 90vw'
          }
          className="transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-105"
        />
      </div>
      <div
        className={cn(
          'flex flex-1 flex-col gap-sm p-lg',
          isWide && 'lg:justify-center lg:gap-md lg:p-xl',
        )}
      >
        <div className="flex flex-wrap items-center gap-sm">
          <Badge variant="accent">{post.type.name}</Badge>
          <span className="type-small text-muted tabular-nums">
            {post.readingTimeMinutes} min read
          </span>
        </div>
        <Heading
          className={cn(
            'text-balance break-words text-primary',
            isWide ? 'type-h2' : 'type-h4',
          )}
        >
          <Link
            href={`/posts/${post.slug}`}
            className="decoration-primary-500 decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0"
          >
            {post.title}
          </Link>
        </Heading>
        <p
          className={cn(
            'type-small break-words text-pretty text-secondary',
            isWide ? 'line-clamp-4 lg:type-body' : 'line-clamp-3',
          )}
        >
          {post.excerpt}
        </p>
        <div
          className={cn(
            'mt-auto border-t border-border pt-md',
            isWide && 'lg:mt-0',
          )}
        >
          <Byline author={post.author}>
            <time
              dateTime={post.publishedAt}
              className="type-small text-muted tabular-nums"
            >
              {formatDate(post.publishedAt)}
            </time>
          </Byline>
        </div>
      </div>
    </article>
  );
}
