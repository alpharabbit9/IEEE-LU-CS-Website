import type { CSSProperties, ReactNode } from 'react';
import { type MotifName, NetworkMotif } from './network-motif';

interface PageHeroProps {
  title: string;
  lead?: string;
  motif: MotifName;
  children?: ReactNode;
}

const order = (index: number) => ({ '--enter-index': index }) as CSSProperties;

/**
 * Opening band of a public page. It continues the near-black header, so the two read as one
 * surface, and holds the page's only h1. The drawing fades out towards the text to keep contrast.
 */
export function PageHero({ title, lead, motif, children }: PageHeroProps) {
  return (
    <div className="inverse-surface relative isolate overflow-hidden">
      <div className="absolute inset-y-0 right-0 -z-10 w-full mask-l-from-10% mask-l-to-90% opacity-40 sm:w-3/4 lg:w-3/5 lg:opacity-100">
        <NetworkMotif name={motif} />
      </div>
      <div className="page-container flex flex-col items-start gap-md pt-3xl pb-4xl">
        <h1 className="animate-enter max-w-[18ch] type-display text-balance">
          {title}
        </h1>
        {lead && (
          <p
            className="animate-enter max-w-[52ch] type-body-lg text-pretty"
            style={order(1)}
          >
            {lead}
          </p>
        )}
        {children && (
          <div className="animate-enter mt-sm" style={order(2)}>
            {children}
          </div>
        )}
      </div>
      <div
        aria-hidden
        className="animate-grow-line absolute inset-x-0 bottom-0 h-1 bg-primary-500"
      />
    </div>
  );
}
