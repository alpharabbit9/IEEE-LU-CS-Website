import { Clock } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArticleBody } from '@/components/shared/article-body';
import { CoverImage } from '@/components/shared/cover-image';
import { NetworkMotif } from '@/components/shared/network-motif';
import { Reveal } from '@/components/shared/reveal';
import { chipClassName } from '@/components/ui/chip';
import { Badge } from '@/components/ui/badge';
import { CARD } from '@/components/ui/card';
import { TextLink } from '@/components/ui/text-link';
import { MemberAvatar } from '@/features/members/components/member-avatar';
import { formatDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { postsHref } from '../../public-posts';
import { PostTypeIcon } from '../../type-icon';
import type { PublicPost } from '../../types';
import { PostCard } from './post-card';

const order = (index: number) => ({ '--enter-index': index }) as CSSProperties;

/** POST-02..04. */
export function PostDetail({ post }: { post: PublicPost }) {
  const { author, tags, related } = post;
  return (
    <article>
      <div aria-hidden className="reading-progress" />
      <header className="inverse-surface relative isolate overflow-hidden">
        <div className="absolute inset-y-0 right-0 -z-10 w-full mask-l-from-10% mask-l-to-90% opacity-30 lg:w-3/5">
          <NetworkMotif name="pages" />
        </div>
        <div className="page-container flex flex-col items-start gap-md pt-2xl pb-4xl">
          <div className="animate-enter">
            <Badge variant="accent">
              <PostTypeIcon code={post.type.code} className="size-4" />
              {post.type.name}
            </Badge>
          </div>
          <h1
            className="animate-enter max-w-[24ch] type-display text-balance break-words"
            style={order(1)}
          >
            {post.title}
          </h1>
          <p
            className="animate-enter flex flex-wrap items-center gap-x-md gap-y-xs type-body tabular-nums"
            style={order(2)}
          >
            <span className="font-medium">{author.fullName}</span>
            <time dateTime={post.publishedAt}>
              {formatDate(post.publishedAt)}
            </time>
            <span className="inline-flex items-center gap-xs">
              <Clock aria-hidden strokeWidth={1.5} className="size-4" />
              {post.readingTimeMinutes} min read
            </span>
          </p>
        </div>
      </header>

      <div className="page-container flex flex-col gap-2xl pb-3xl lg:pb-4xl">
        <div
          className="animate-enter relative z-10 -mt-3xl aspect-video overflow-hidden rounded-lg shadow-lg lg:aspect-21/9"
          style={order(3)}
        >
          <CoverImage
            url={post.coverUrl}
            motif="pages"
            icon={<PostTypeIcon code={post.type.code} className="size-6" />}
            priority
            sizes="(min-width: 75rem) 1200px, 95vw"
          />
        </div>
        <div className="mx-auto flex w-full max-w-[65ch] flex-col gap-2xl">
          <ArticleBody html={post.body} className="type-body-lg text-primary" />
          {tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-sm">
              {tags.map(({ slug, name }) => (
                <li key={slug}>
                  <Link
                    href={postsHref({ tag: slug })}
                    className={chipClassName()}
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <aside
            aria-label="Author"
            className={cn(
              CARD,
              'flex flex-col items-start gap-md p-lg sm:flex-row sm:items-center',
            )}
          >
            <MemberAvatar
              name={author.fullName}
              photoUrl={author.photoUrl}
              sizes="80px"
              className="size-20 rounded-md type-h3"
            />
            <div className="flex min-w-0 flex-col gap-xs">
              <p className="type-small text-muted">Written by</p>
              <p className="type-h4 break-words text-primary">
                {author.fullName}
              </p>
              {author.slug && (
                <TextLink href={`/members/${author.slug}`}>
                  See their profile
                </TextLink>
              )}
            </div>
          </aside>
        </div>
        {related.length > 0 && (
          <section className="flex flex-col gap-lg">
            <h2 className="type-h2 text-primary">Keep reading</h2>
            <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
              {related.map((one, index) => (
                <Reveal
                  as="li"
                  key={one.slug}
                  index={index}
                  className="flex min-w-0"
                >
                  <PostCard post={one} headingLevel="h3" />
                </Reveal>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
