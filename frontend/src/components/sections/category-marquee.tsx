'use client';

import { Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { buttonClassName } from '@/components/ui/button';
import type { CategoryRef } from '@/features/events/types';
import { cn } from '@/lib/utils';

/**
 * The event categories as a moving strip under the hero (design.md §8). It pauses under the pointer,
 * while a link has focus, and with its button (WCAG 2.2.2). Under reduced motion it is a still,
 * wrapped row and the button disappears.
 */
export function CategoryMarquee({ categories }: { categories: CategoryRef[] }) {
  const [paused, setPaused] = useState(false);
  if (categories.length === 0) return null;
  const Icon = paused ? Play : Pause;
  return (
    <nav
      aria-label="Event categories"
      className="flex items-center border-b border-border bg-surface-card"
    >
      <div className="group min-w-0 flex-1 overflow-hidden motion-safe:mask-x-from-90% motion-safe:mask-x-to-100%">
        <div
          className={cn(
            'animate-marquee flex w-max group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:w-full',
            paused && '[animation-play-state:paused]',
          )}
        >
          <Row categories={categories} />
          <Row categories={categories} copy />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        className={buttonClassName(
          'ghost',
          'mx-sm motion-reduce:hidden',
          'icon',
        )}
      >
        <Icon aria-hidden strokeWidth={1.5} className="size-5" />
        <span className="sr-only">
          {paused ? 'Move the categories again' : 'Stop the moving categories'}
        </span>
      </button>
    </nav>
  );
}

/** The copy only closes the loop: it is hidden from assistive technology and the Tab order. */
function Row({
  categories,
  copy = false,
}: {
  categories: CategoryRef[];
  copy?: boolean;
}) {
  return (
    <ul
      aria-hidden={copy || undefined}
      inert={copy || undefined}
      className={cn(
        'flex shrink-0 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center',
        copy && 'motion-reduce:hidden',
      )}
    >
      {categories.map(({ slug, name }) => (
        <li key={slug} className="flex items-center">
          <Link
            href={`/events?category=${slug}`}
            prefetch={false}
            className="px-lg py-md type-h4 whitespace-nowrap text-primary decoration-primary-500 decoration-2 underline-offset-4 hover:underline"
          >
            {name}
          </Link>
          <span
            aria-hidden
            className="size-2 rotate-45 bg-primary-500 motion-reduce:hidden"
          />
        </li>
      ))}
    </ul>
  );
}
