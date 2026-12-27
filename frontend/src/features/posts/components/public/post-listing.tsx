import { IconTile } from '@/components/shared/icon-tile';
import { TextLink } from '@/components/ui/text-link';
import { formatDate } from '@/lib/dates';
import { PostTypeIcon } from '../../type-icon';
import type { PostCardData } from '../../types';

/** MEM-13: the posts of one member on their profile. */
export function PostListing({ posts }: { posts: PostCardData[] }) {
  return (
    <ul className="flex flex-col">
      {posts.map(({ slug, title, type, excerpt, publishedAt }) => (
        <li key={slug} className="flex gap-md border-t border-border py-md">
          <IconTile size="sm">
            <PostTypeIcon code={type.code} className="size-5" />
          </IconTile>
          <div className="flex min-w-0 flex-col gap-xs">
            <h3 className="type-h4 break-words">
              <TextLink href={`/posts/${slug}`}>{title}</TextLink>
            </h3>
            <p className="type-small text-secondary tabular-nums">
              {type.name} ·{' '}
              <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
            </p>
            <p className="line-clamp-2 max-w-[65ch] type-body break-words text-secondary">
              {excerpt}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
