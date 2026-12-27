import { CalendarDays } from 'lucide-react';
import { PageHero } from '@/components/shared/page-hero';
import { buttonClassName } from '@/components/ui/button';
import Link from 'next/link';
import { BackLink } from '@/components/ui/text-link';
import { PeoplePages } from '@/features/members/components/public/people-pages';

import { hrefWith } from '@/lib/list-query';
import type { Album } from '../../types';
import { AlbumPhotos } from './album-photos';

/** GAL-01..04, GAL-06. `path` is the address of this page. */
export function AlbumView({
  album,
  path,
  cursor,
}: {
  album: Album;
  path: string;
  cursor: string;
}) {
  return (
    <>
      <PageHero
        title={album.title}
        lead={album.description ?? undefined}
        motif="frames"
      >
        {album.event && (
          <Link
            href={`/events/${album.event.slug}`}
            className={buttonClassName('primary')}
          >
            <CalendarDays aria-hidden strokeWidth={1.5} className="size-5" />
            About the event
          </Link>
        )}
      </PageHero>
      <div className="page-container flex flex-col gap-xl py-3xl lg:py-4xl">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <BackLink href="/gallery">All albums</BackLink>
          <p className="type-small text-secondary tabular-nums">
            {album.itemCount === 1
              ? '1 photo or video'
              : `${album.itemCount} photos and videos`}{' '}
            · {album.year}
          </p>
        </div>
        <h2 className="sr-only">Photos and videos</h2>
        <AlbumPhotos album={album.title} items={album.items} />
        <PeoplePages
          firstHref={cursor && path}
          nextHref={
            album.nextCursor && hrefWith(path, { cursor: album.nextCursor })
          }
        />
      </div>
    </>
  );
}
