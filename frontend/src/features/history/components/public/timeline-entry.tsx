import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Reveal } from '@/components/shared/reveal';
import { chipClassName } from '@/components/ui/chip';
import { CARD } from '@/components/ui/card';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { LINK_KINDS, linkHref } from '../../links';
import type { HistoryEntry, HistoryLink } from '../../types';

/** One moment, with the way to what it is about (HIS-02, HIS-03). */
export function TimelineEntry({ entry }: { entry: HistoryEntry }) {
  const { title, description, entryDate, imageUrl, links } = entry;
  const Icon = LINK_KINDS[links[0]?.kind]?.icon;
  return (
    <Reveal as="li" className="relative pl-2xl">
      <span
        aria-hidden
        className="absolute top-md left-0 flex size-8 -translate-x-1/2 items-center justify-center rounded-pill bg-primary-500 text-on-primary ring-4 ring-page"
      >
        {Icon ? (
          <Icon strokeWidth={1.5} className="size-4" />
        ) : (
          <span className="size-2 rounded-pill bg-current" />
        )}
      </span>
      <article
        className={cn(
          CARD,

          'group flex flex-col overflow-hidden md:flex-row',
        )}
      >
        {imageUrl && (
          <div className="relative aspect-video shrink-0 overflow-hidden md:aspect-auto md:w-2/5">
            <Image
              src={imageUrl}
              alt=""
              fill
              sizes="(min-width: 768px) 360px, 100vw"
              className="object-cover transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-105"
            />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-sm p-lg">
          <time
            dateTime={entryDate}
            className="type-small font-medium text-secondary tabular-nums"
          >
            {formatDay(entryDate)}
          </time>
          <h3 className="type-h3 text-balance break-words text-primary">
            {title}
          </h3>
          {description && (
            <p className="max-w-[65ch] type-body text-pretty break-words whitespace-pre-line text-secondary">
              {description}
            </p>
          )}
          {links.length > 0 && (
            <ul className="mt-xs flex flex-wrap gap-sm">
              {links.map((link) => (
                <li key={link.kind} className="max-w-full">
                  <RecordLink link={link} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </article>
    </Reveal>
  );
}

export function RecordLink({ link }: { link: HistoryLink }) {
  const { icon: Icon, label } = LINK_KINDS[link.kind];
  return (
    <Link href={linkHref(link)} className={chipClassName(false, 'group/link')}>
      <Icon aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
      <span className="sr-only">{label}: </span>
      <span className="truncate">{link.title}</span>
      <ArrowRight
        aria-hidden
        strokeWidth={1.5}
        className="size-4 shrink-0 transition-[translate] duration-fast ease-out motion-safe:group-hover/link:translate-x-1"
      />
    </Link>
  );
}
