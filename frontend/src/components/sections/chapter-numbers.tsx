import type { CSSProperties } from 'react';
import { Award, CalendarDays, type LucideIcon, Users } from 'lucide-react';
import { Reveal } from '@/components/shared/reveal';
import { CountUp } from '@/features/statistics/components/count-up';
import type { Statistic } from '@/features/statistics/types';

/** Long enough to watch, as in the club site the user chose as a model. */
const COUNT_MS = 2000;
/** Not counted from any record: the chapter's own statement. */
const YEARS = 5;

/**
 * HOME-04: three small cards under "Who we are" that count up when they are scrolled to. Members and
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
      className="power-on page-container"
    >
      <dl className="quiet flex justify-center gap-(--gap) [--gap:var(--space-sm)] sm:[--gap:var(--space-xl)] lg:[--gap:14vw]">
        {cards.map(({ icon: Icon, label, value, suffix }, index) => (
          <Reveal
            key={label}
            index={index}
            className="relative flex aspect-square w-full max-w-52 min-w-0 flex-col-reverse items-center justify-center gap-xs rounded-2xl border border-border ember p-sm text-center shadow-lg sm:p-md"
          >
            <dt className="min-h-[2lh] type-small text-secondary sm:min-h-0 sm:type-body-lg sm:font-medium">
              {label}
            </dt>
            <dd className="flex flex-col-reverse items-center gap-sm type-h1 text-primary tabular-nums sm:type-hero">
              <Line index={index} count={cards.length} />
              <CountUp value={value} suffix={suffix} duration={COUNT_MS} />
              <Icon
                aria-hidden
                strokeWidth={1.5}
                className="size-6 shrink-0 text-primary-500 sm:size-8"
              />
            </dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}

/**
 * The hero's line again. It comes from the card before, meets this one at its edge and goes around
 * it. Nothing runs behind the cards.
 */
function Line({ index, count }: { index: number; count: number }) {
  const pieces = 2 * count - 1;
  const at = (piece: number) => ({ '--at': piece / pieces }) as CSSProperties;

  return (
    <>
      {index > 0 && (
        <span
          aria-hidden
          style={at(2 * index - 1)}
          className="power-line absolute top-1/2 right-full h-px w-[calc(var(--gap)+2px)] bg-primary-500"
        />
      )}
      <span
        aria-hidden
        style={at(2 * index)}
        className="power-line pointer-events-none absolute -inset-px rounded-2xl border border-primary-500"
      />
    </>
  );
}

interface Card {
  icon: LucideIcon;
  label: string;
  value: number;
  suffix?: string;
}
