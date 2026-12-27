import { Images } from 'lucide-react';
import Link from 'next/link';
import { CoverImage } from '@/components/shared/cover-image';
import { countText } from '../../gallery-text';
import type { AlbumCard as Card } from '../../types';

/** GAL-01. A pile of prints: two more sheets show behind the cover and fan out on hover. */
export function AlbumCard({
  album,
  priority = false,
}: {
  album: Card;
  priority?: boolean;
}) {
  const sheet =
    'absolute inset-0 rounded-md border border-border bg-surface-card shadow-sm transition-[rotate,translate] duration-slow ease-out';
  return (
    <Link
      href={`/gallery/${album.slug}`}
      className="group flex w-full flex-col gap-md rounded-md"
    >
      <span className="relative block aspect-4/3">
        <span
          aria-hidden
          className={`${sheet} rotate-2 motion-safe:group-hover:translate-x-2 motion-safe:group-hover:rotate-5`}
        />
        <span
          aria-hidden
          className={`${sheet} -rotate-1 motion-safe:group-hover:-translate-x-2 motion-safe:group-hover:-rotate-4`}
        />
        <span className="absolute inset-0 overflow-hidden rounded-md shadow-md">
          <CoverImage
            url={album.coverUrl}
            motif="frames"
            icon={<Images aria-hidden strokeWidth={1.5} className="size-6" />}
            priority={priority}
            sizes="(min-width: 64rem) 368px, (min-width: 40rem) 45vw, 90vw"
            className="transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-105"
          />
          <span className="absolute right-sm bottom-sm flex items-center gap-xs rounded-pill bg-surface-card px-sm py-xs type-caption font-medium text-primary tabular-nums shadow-sm">
            <Images aria-hidden strokeWidth={1.5} className="size-4" />
            {countText(album.itemCount)}
          </span>
        </span>
      </span>
      <h3 className="type-h4 text-balance break-words text-primary decoration-primary-500 decoration-2 underline-offset-4 group-hover:underline">
        {album.title}
      </h3>
    </Link>
  );
}
