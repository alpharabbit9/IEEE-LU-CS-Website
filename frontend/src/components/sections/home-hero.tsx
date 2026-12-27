import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { buttonClassName, GHOST_ON_INVERSE } from '@/components/ui/button';
import { HeroBackdrop } from './hero-backdrop';

const order = (index: number) => ({ '--enter-index': index }) as CSSProperties;

/** HOME-01, HOME-02. The drawing stands alone until the chapter supplies a photograph (NC-04). */
export function HomeHero({ chapterName }: { chapterName: string }) {
  return (
    <section className="inverse-surface relative isolate flex min-h-[min(80svh,48rem)] flex-col justify-center overflow-hidden">
      <HeroBackdrop />
      <div className="page-container flex flex-col items-start gap-lg py-4xl">
        <p className="animate-enter max-w-[44ch] border-l-4 border-primary-500 pl-md type-body font-medium text-balance">
          {chapterName}
        </p>
        <h1
          className="animate-enter max-w-[16ch] type-display text-balance"
          style={order(1)}
        >
          Building the Next Generation of Computing Leaders
        </h1>
        <p
          className="animate-enter max-w-[52ch] type-body-lg text-pretty"
          style={order(2)}
        >
          Workshops, hackathons, research and people to share them with, at
          Leading University.
        </p>
        <div
          className="animate-enter mt-sm flex flex-wrap gap-md"
          style={order(3)}
        >
          <Link
            href="/about"
            className={buttonClassName('primary', 'group px-lg')}
          >
            Explore Chapter
            <ArrowRight
              aria-hidden
              strokeWidth={1.5}
              className="size-5 transition-[translate] duration-base ease-out motion-safe:group-hover:translate-x-1"
            />
          </Link>
          <Link
            href="/join"
            className={buttonClassName(
              'ghost',
              `${GHOST_ON_INVERSE} border-current px-lg hover:border-primary-500`,
            )}
          >
            Join Us
          </Link>
        </div>
      </div>
      <div
        aria-hidden
        className="animate-grow-line absolute inset-x-0 bottom-0 h-1 bg-primary-500"
      />
    </section>
  );
}
