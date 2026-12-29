import Link from 'next/link';
import type { AchievementCardData } from '@/features/achievements/types';
import { SectionHeading } from './section-heading';

/** The ink of everything inside follows the dark band, in both themes. */
const ON_INK =
  'inverse-surface [--text-primary:var(--text-inverse)] [--text-secondary:var(--text-inverse)]';

/** HOME-09: one line per achievement, the result first, on the one dark band of the page. */
export function AchievementsStrip({ items }: { items: AchievementCardData[] }) {
  if (items.length === 0) return null;
  return (
    <section className={ON_INK}>
      <div className="page-container flex flex-col gap-xl py-3xl lg:gap-2xl lg:py-4xl">
        <SectionHeading
          title="What our members won"
          links={[{ href: '/achievements', label: 'All achievements' }]}
        />
        <ul className="divide-y divide-border-strong/40">
          {items.map(({ id, rank, title, eventName, author, category }) => (
            <li key={id}>
              <Link
                href={`/members/${author.slug}`}
                className="group grid gap-x-3xl gap-y-xs py-md lg:py-lg lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] lg:items-baseline"
              >
                <span className="type-h1 text-primary-500">
                  {rank ?? category.name}
                </span>
                <span className="type-h2 break-words decoration-primary-500 decoration-2 underline-offset-4 group-hover:underline">
                  {eventName ?? title}
                </span>
                <span className="type-body-lg lg:text-right">
                  {author.fullName}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
