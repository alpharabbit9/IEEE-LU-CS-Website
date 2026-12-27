'use client';

import { Maximize2, Play } from 'lucide-react';
import Image from 'next/image';
import { type MouseEvent, useRef, useState } from 'react';
import { NetworkMotif } from '@/components/shared/network-motif';
import { Reveal } from '@/components/shared/reveal';
import { CARD } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { itemAlt } from '../../gallery-text';
import type { GalleryItem } from '../../types';
import { Lightbox } from './lightbox';

/**
 * GAL-03, GAL-04: whole pictures in columns, each opening the viewer. Every tile is a real link to
 * its picture, so it also works before or without JavaScript.
 */
export function AlbumPhotos({
  album,
  items,
}: {
  album: string;
  items: GalleryItem[];
}) {
  const [open, setOpen] = useState<number | null>(null);
  const tiles = useRef<(HTMLAnchorElement | null)[]>([]);
  // The one looked at last, so that the way back leads to it and not to where the visitor began.
  const last = useRef(0);

  const show = (index: number) => {
    last.current = index;
    setOpen(index);
  };
  return (
    <>
      <ul className="columns-2 gap-md lg:columns-3">
        {items.map((item, index) => (
          <Reveal as="li" key={item.id} className="mb-md break-inside-avoid">
            <a
              ref={(node) => {
                tiles.current[index] = node;
              }}
              href={item.url}
              onClick={(event: MouseEvent) => {
                // A new tab stays possible.
                if (event.ctrlKey || event.metaKey || event.shiftKey) return;
                event.preventDefault();
                show(index);
              }}
              className={cn(
                CARD,
                'group relative block overflow-hidden transition-[box-shadow] duration-base ease-out hover:shadow-lg',
              )}
            >
              {item.type === 'IMAGE' ? (
                <Photo item={item} album={album} isFirst={index < 2} />
              ) : (
                <VideoTile alt={itemAlt(item, album)} />
              )}
              {item.caption && (
                <span
                  aria-hidden
                  className="inverse-surface block px-md py-sm type-small sm:absolute sm:inset-x-0 sm:bottom-0 sm:translate-y-full sm:transition-[translate] sm:duration-base sm:ease-out sm:group-hover:translate-y-0 sm:group-focus-visible:translate-y-0"
                >
                  {item.caption}
                </span>
              )}
            </a>
          </Reveal>
        ))}
      </ul>
      <Lightbox
        album={album}
        items={items}
        index={open}
        onChange={show}
        onClose={() => setOpen(null)}
        returnTo={() => tiles.current[last.current]}
      />
    </>
  );
}

function Photo({
  item,
  album,
  isFirst,
}: {
  item: GalleryItem;
  album: string;
  isFirst: boolean;
}) {
  return (
    <>
      <Image
        src={item.url}
        alt={itemAlt(item, album)}
        width={item.width ?? 4}
        height={item.height ?? 3}
        sizes="(min-width: 64rem) 368px, 45vw"
        preload={isFirst}
        className="h-auto w-full transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-103"
      />
      <span
        aria-hidden
        className="absolute top-sm right-sm flex size-10 items-center justify-center rounded-pill bg-surface-card text-primary opacity-0 shadow-md transition-[opacity,scale] duration-base ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:scale-75 motion-safe:group-hover:scale-100"
      >
        <Maximize2 strokeWidth={1.5} className="size-5" />
      </span>
    </>
  );
}

/** Drawn, not fetched: nothing is asked of YouTube or Vimeo until somebody opens the video. */
function VideoTile({ alt }: { alt: string }) {
  return (
    <span className="inverse-surface relative flex aspect-video items-center justify-center">
      <span aria-hidden className="absolute inset-0 opacity-50">
        <NetworkMotif name="frames" />
      </span>
      <span
        aria-hidden
        className="relative flex size-14 items-center justify-center rounded-pill bg-primary-500 pl-0.5 text-on-primary shadow-md transition-[scale] duration-base ease-out motion-safe:group-hover:scale-110"
      >
        <Play strokeWidth={1.5} className="size-6" />
      </span>
      <span className="sr-only">Play video: {alt}</span>
    </span>
  );
}
