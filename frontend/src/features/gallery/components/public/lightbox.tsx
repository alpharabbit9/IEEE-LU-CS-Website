'use client';

import { Dialog } from '@base-ui/react/dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Image from 'next/image';
import { type PointerEvent, useRef } from 'react';
import { itemAlt } from '../../gallery-text';
import type { GalleryItem } from '../../types';

/** How far a finger must travel sideways to count as a swipe. */
const SWIPE_PX = 48;
const CONTROL =
  'flex size-12 items-center justify-center rounded-pill bg-surface-card text-primary shadow-md transition-[background-color,scale] duration-fast ease-out hover:bg-primary-500 hover:text-on-primary motion-safe:active:scale-96';

/**
 * GAL-03. Base UI keeps the focus inside, closes on Escape and locks the page behind. Arrow keys,
 * Home, End, the buttons and a swipe move; the ends meet.
 */
export function Lightbox({
  album,
  items,
  index,
  onChange,
  onClose,
  returnTo,
}: {
  album: string;
  items: GalleryItem[];
  /** Null = closed. */
  index: number | null;
  onChange: (index: number) => void;
  onClose: () => void;
  returnTo: () => HTMLElement | null;
}) {
  const startX = useRef<number | null>(null);
  const item = index === null ? undefined : items[index];
  const go = (step: number) => {
    if (index !== null) onChange((index + step + items.length) % items.length);
  };
  const onPointerUp = (event: PointerEvent) => {
    const from = startX.current;
    startX.current = null;
    if (from === null) return;
    const moved = event.clientX - from;
    if (Math.abs(moved) >= SWIPE_PX) go(moved < 0 ? 1 : -1);
  };

  return (
    <Dialog.Root
      open={item !== undefined}
      onOpenChange={(open) => !open && onClose()}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-surface-inverse transition-opacity duration-base ease-out data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          finalFocus={returnTo}
          onKeyDown={(event) => {
            const moves: Record<string, () => void> = {
              ArrowRight: () => go(1),
              ArrowLeft: () => go(-1),
              Home: () => onChange(0),
              End: () => onChange(items.length - 1),
            };
            const move = moves[event.key];
            if (!move) return;
            event.preventDefault();
            move();
          }}
          className="inverse-surface fixed inset-0 z-50 flex flex-col overscroll-contain transition-opacity duration-base ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
        >
          {item && index !== null && (
            <>
              <div className="flex items-center justify-between gap-md p-md">
                <Dialog.Title className="min-w-0 truncate type-body font-medium">
                  {album}
                </Dialog.Title>
                <Dialog.Close aria-label="Close" className={CONTROL}>
                  <X aria-hidden strokeWidth={1.5} className="size-6" />
                </Dialog.Close>
              </div>
              <div
                className="relative min-h-0 flex-1 touch-pan-y"
                onPointerDown={(event) => {
                  startX.current =
                    event.pointerType === 'mouse' ? null : event.clientX;
                }}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                  startX.current = null;
                }}
              >
                <Shown key={item.id} item={item} album={album} />
              </div>
              <div className="flex items-center justify-between gap-md p-md">
                <button
                  type="button"
                  aria-label="Previous"
                  disabled={items.length < 2}
                  onClick={() => go(-1)}
                  className={CONTROL}
                >
                  <ChevronLeft
                    aria-hidden
                    strokeWidth={1.5}
                    className="size-6"
                  />
                </button>
                <div
                  aria-live="polite"
                  className="flex min-w-0 flex-col items-center text-center"
                >
                  {item.caption && (
                    <p className="max-w-[60ch] type-body text-pretty">
                      {item.caption}
                    </p>
                  )}
                  <p className="type-small tabular-nums">
                    {index + 1} of {items.length}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Next"
                  disabled={items.length < 2}
                  onClick={() => go(1)}
                  className={CONTROL}
                >
                  <ChevronRight
                    aria-hidden
                    strokeWidth={1.5}
                    className="size-6"
                  />
                </button>
              </div>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Shown({ item, album }: { item: GalleryItem; album: string }) {
  if (item.type === 'VIDEO_EMBED') {
    return (
      <div className="absolute inset-0 flex items-center justify-center px-md">
        <iframe
          src={item.url}
          title={itemAlt(item, album)}
          allow="fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="aspect-video max-h-full w-full max-w-240 rounded-md"
        />
      </div>
    );
  }
  return (
    <Image
      src={item.url}
      alt={itemAlt(item, album)}
      fill
      sizes="100vw"
      draggable={false}
      className="animate-photo object-contain px-md"
    />
  );
}
