import Link from 'next/link';
import { type CSSProperties, Fragment } from 'react';
import { Robot } from '@/components/sections/robot';
import { buttonClassName } from '@/components/ui/button';
import type { AboutContent } from '@/features/about/types';
import { cn } from '@/lib/utils';

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  nbsp: ' ',
};

/** The words of the first paragraph of the sanitised HTML the API sends, or of all of it. */
export function firstWords(html: string): string[] {
  return (/<p>[\s\S]*?<\/p>/.exec(html)?.[0] ?? html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name])
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * HOME-03: who the chapter is, beside its robot, each on a card with a hairline edge. The words switch on one after another as they are
 * scrolled to, and then a line like the one in the hero runs from its card to the robot's (`power-on`, motion.css).
 * Left out while there is no introduction. Mission and vision follow where they
 * are written. The numbers have their own cards below (ChapterNumbers).
 */
export function AboutPreview({ content }: { content: AboutContent | null }) {
  const text = content && (content.intro ?? content.mission);
  if (!text) return null;
  const words = firstWords(text);
  const more = [
    { title: 'Our mission', html: content.intro && content.mission },
    { title: 'Our vision', html: content.vision },
  ].filter(({ html }) => html);

  return (
    <section className="page-container quiet grid gap-md [--quiet-x:0px] lg:grid-cols-2 lg:gap-x-2xl">
      <div className="relative z-10 flex flex-col gap-md">
        <div className={cn(PANEL, 'power-on flex flex-1 flex-col gap-lg')}>
          <h2 className="type-display text-primary">Who we are</h2>
          <p className="cursor-default type-h2 text-pretty text-primary">
            {words.map((word, index) => (
              <Fragment key={index}>
                {index > 0 && ' '}
                <span
                  className="power-word"
                  style={{ '--at': index / words.length } as CSSProperties}
                >
                  {word}
                </span>
              </Fragment>
            ))}
          </p>
          <div className="flex items-center">
            <Link
              href="/about"
              className={buttonClassName(
                'secondary',
                'min-h-12 shrink-0 px-lg shadow-sm',
              )}
            >
              More about the chapter
            </Link>
            <Wire />
          </div>
        </div>
        {more.map(({ title, html }) => (
          <div key={title} className={cn(PANEL, 'flex flex-col gap-sm')}>
            <h3 className="type-h3 text-primary">{title}</h3>
            <p className="type-body-lg text-pretty text-secondary">
              {firstWords(html!).join(' ')}
            </p>
          </div>
        ))}
      </div>
      <Robot />
    </section>
  );
}

/** A hairline edge and a step of colour lift it off the page. */
const PANEL =
  'rounded-2xl border border-border bg-surface-raised p-lg shadow-sm lg:p-xl';

/** From the button to the robot, with the corners of the hero's line. Beside each other only. */
function Wire() {
  return (
    <span
      aria-hidden
      className="power-wire relative -mr-[calc(var(--space-xl)+var(--space-2xl))] z-10 h-20 flex-1 max-lg:hidden"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible text-primary-500"
      >
        <path
          d="M0 50H38V12H100"
          fill="none"
          stroke="currentColor"
          strokeWidth={4}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="absolute top-[12%] right-0 size-4 translate-x-1/2 -translate-y-1/2 border-4 border-primary-500 bg-surface-raised" />
    </span>
  );
}
