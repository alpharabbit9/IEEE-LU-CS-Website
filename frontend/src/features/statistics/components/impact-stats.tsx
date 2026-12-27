import { Reveal } from '@/components/shared/reveal';
import { STATISTIC_ICONS } from '../statistic-icons';
import type { Statistic } from '../types';
import { CountUp } from './count-up';

/** The chapter in numbers (HOME-04, ABT-04). Nothing at all when no number is chosen. */
export function ImpactStats({ items }: { items: Statistic[] }) {
  if (items.length === 0) return null;
  return (
    <section
      aria-label="The chapter in numbers"
      className="border-b border-border bg-surface-card"
    >
      <dl className="page-container grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-x-lg gap-y-xl py-2xl lg:py-3xl">
        {items.map(({ key, label, value }, index) => {
          const Icon = STATISTIC_ICONS[key];
          return (
            <Reveal
              key={key}
              index={index}
              className="group flex min-w-0 flex-col-reverse justify-end gap-xs"
            >
              <dt className="type-body text-muted">{label}</dt>
              <dd className="type-display text-primary tabular-nums">
                <Icon
                  aria-hidden
                  strokeWidth={1.5}
                  className="mb-sm size-6 text-primary-500 transition-[translate] duration-base ease-out motion-safe:group-hover:-translate-y-1"
                />
                <CountUp value={value} />
              </dd>
            </Reveal>
          );
        })}
      </dl>
    </section>
  );
}
