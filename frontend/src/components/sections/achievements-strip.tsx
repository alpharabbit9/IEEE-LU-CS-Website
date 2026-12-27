import Link from 'next/link';
import { IconTile } from '@/components/shared/icon-tile';
import { Reveal } from '@/components/shared/reveal';
import { CARD } from '@/components/ui/card';
import { CategoryIcon } from '@/features/achievements/category-icon';
import type { AchievementCardData } from '@/features/achievements/types';
import { cn } from '@/lib/utils';
import { SectionHeading } from './section-heading';

/** HOME-09, design.md §13.6: one line per achievement, an icon instead of a photo. */
export function AchievementsStrip({ items }: { items: AchievementCardData[] }) {
  if (items.length === 0) return null;
  return (
    <section className="page-container flex flex-col gap-xl">
      <SectionHeading
        title="What our members achieved"
        lead="From campus contests to national stages"
        links={[{ href: '/achievements', label: 'See all achievements' }]}
      />
      <ul className={cn(CARD, 'flex flex-col overflow-hidden')}>
        {items.map(
          ({ id, category, rank, title, eventName, author }, index) => (
            <Reveal
              as="li"
              key={id}
              index={index}
              className="border-b border-border last:border-0"
            >
              <Link
                href={`/members/${author.slug}`}
                className="group flex items-center gap-md px-lg py-md transition-colors duration-fast hover:bg-page"
              >
                <IconTile className="transition-[rotate] duration-base ease-out motion-safe:group-hover:-rotate-6">
                  <CategoryIcon slug={category.slug} className="size-6" />
                </IconTile>
                <span className="flex min-w-0 flex-1 flex-col gap-xs sm:flex-row sm:items-baseline sm:justify-between sm:gap-lg">
                  <span className="type-h4 break-words text-primary">
                    {[rank, eventName ?? title].filter(Boolean).join(', ')}
                  </span>
                  <span className="shrink-0 type-body text-secondary">
                    {author.fullName}
                  </span>
                </span>
              </Link>
            </Reveal>
          ),
        )}
      </ul>
    </section>
  );
}
