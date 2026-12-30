'use client';

import { Pause, Play } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { buttonClassName } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** So many tiles that one round is wider than any screen. */
const MIN_TILES = 14;

/**
 * Tiles that pass from left to right without an end (design.md §8). The strip rests under the pointer,
 * while a tile has focus, and with its button (WCAG 2.2.2). With reduced motion it is a still row that
 * wraps, and the button is gone. Only one set of tiles is real: the others close the loop and are
 * hidden from assistive technology and the Tab order.
 */
export function LogoStrip({
  title,
  links,
  items,
}: {
  title: ReactNode;
  /** Beside the button that stops the strip. */
  links: ReactNode;
  items: { key: string; tile: ReactNode }[];
}) {
  const [isStopped, setIsStopped] = useState(false);
  const Icon = isStopped ? Play : Pause;
  const sets = Math.ceil(MIN_TILES / items.length);
  // The second half is what stands on the screen first, so the real set opens it.
  const all = Array.from({ length: sets * 2 }, (_, index) => index);
  return (
    <div className="flex flex-col gap-xl lg:gap-2xl">
      <div className="page-container flex flex-wrap items-center justify-between gap-x-xl gap-y-lg">
        {title}
        <div className="flex flex-wrap items-center gap-sm">
          {links}
          <button
            type="button"
            onClick={() => setIsStopped(!isStopped)}
            className={buttonClassName('ghost', 'motion-reduce:hidden', 'icon')}
          >
            <Icon aria-hidden strokeWidth={1.5} className="size-5" />
            <span className="sr-only">
              {isStopped ? 'Move the logos again' : 'Stop the moving logos'}
            </span>
          </button>
        </div>
      </div>
      <div className="quiet [--quiet-x:0px]">
        <div
          className="strip-window overflow-hidden py-sm motion-safe:mask-x-from-92% motion-safe:mask-x-to-100%"
          // A tile with focus is shown in full; afterwards the strip is back in its place.
          onFocus={(event) =>
            event.target.scrollIntoView({ block: 'nearest', inline: 'center' })
          }
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              event.currentTarget.scrollTo({ left: 0 });
          }}
        >
          <div
            data-stopped={isStopped || undefined}
            className="strip flex w-max motion-reduce:w-full"
            style={{ animationDuration: `${sets * items.length * 5}s` }}
          >
            {all.map((index) => {
              const isCopy = index !== sets;
              return (
                <ul
                  key={index}
                  aria-hidden={isCopy || undefined}
                  inert={isCopy || undefined}
                  className={cn(
                    'flex shrink-0 gap-md pr-md motion-reduce:page-container motion-reduce:w-full motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center',
                    isCopy && 'motion-reduce:hidden',
                  )}
                >
                  {items.map(({ key, tile }) => (
                    <li key={key} className="w-56 shrink-0 lg:w-64">
                      {tile}
                    </li>
                  ))}
                </ul>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
