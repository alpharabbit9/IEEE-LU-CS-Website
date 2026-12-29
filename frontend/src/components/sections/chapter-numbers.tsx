import { Award, CalendarDays, type LucideIcon, Users } from 'lucide-react';
import { Reveal } from '@/components/shared/reveal';
import { CountUp } from '@/features/statistics/components/count-up';
import type { Statistic } from '@/features/statistics/types';

/** Long enough to watch, as in the club site the user chose as a model. */
const COUNT_MS = 2000;
/** Not counted from any record: the chapter's own statement. */
const YEARS = 5;

/**
 * HOME-04: three small panes of glass under "Who we are" that count up when they are scrolled to. Members and
 * events come from the records and keep the label set in the dashboard. A number that is switched
 * off there, or still 0, has no card; without either, the years are left out too.
 */
export function ChapterNumbers({
  statistics,
  upcoming,
}: {
  statistics: Statistic[];
  /** Published events still to come: counted by the API, but not hosted yet. */
  upcoming: number;
}) {
  const members = statistics.find(({ key }) => key === 'MEMBERS');
  const events = statistics.find(({ key }) => key === 'EVENTS');
  const counted: Card[] = [
    { icon: Users, label: members?.label ?? '', value: members?.value ?? 0 },
    {
      icon: CalendarDays,
      // "Events" is the label nobody has changed yet.
      label:
        events?.label === 'Events' ? 'Events hosted' : (events?.label ?? ''),
      value: Math.max(0, (events?.value ?? 0) - upcoming),
    },
  ].filter(({ value }) => value > 0);
  if (counted.length === 0) return null;
  const cards: Card[] = [
    ...counted,
    { icon: Award, label: 'Years of excellence', value: YEARS, suffix: '+' },
  ];

  return (
    <section
      aria-label="The chapter in numbers"
      className="relative isolate page-container"
    >
      <Line />
      <dl className="flex justify-center gap-sm sm:gap-xl lg:justify-evenly">
        {cards.map(({ icon: Icon, label, value, suffix }, index) => (
          <Reveal
            key={label}
            index={index}
            className="flex aspect-square w-full max-w-52 min-w-0 flex-col-reverse justify-between rounded-xl glass-page p-sm text-primary transition-[border-color,opacity,translate] duration-base hover:border-primary-500 sm:p-lg"
          >
            <dt className="type-small text-secondary sm:type-body-lg sm:font-medium">
              {label}
            </dt>
            <dd className="flex items-start justify-between gap-sm type-h1 tabular-nums sm:type-hero">
              <CountUp value={value} suffix={suffix} duration={COUNT_MS} />
              <Icon
                aria-hidden
                strokeWidth={1.5}
                className="mt-xs size-7 shrink-0 text-primary-500 max-sm:hidden"
              />
            </dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}

/** The hero's line again. It runs behind the panes, which is what shows that they are glass. */
function Line() {
  return (
    <div
      aria-hidden
      className="power-line absolute inset-x-(--page-gutter) inset-y-0 -z-10 text-primary-500"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="size-full"
      >
        <path
          d="M0 50H21V28H50V72H79V50H100"
          fill="none"
          stroke="currentColor"
          strokeWidth={4}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

interface Card {
  icon: LucideIcon;
  label: string;
  value: number;
  suffix?: string;
}
