import { Reveal } from '@/components/shared/reveal';
import type { AboutActivity } from '@/features/about/types';
import { FlipCard } from './flip-card';

/** design.md §13.3: the nine "What We Do" items (ABT-03) in three groups (ADR 0018 §2). */
const PILLARS = [
  {
    title: 'Learn',
    // One question opens three ways on.
    lines: 'M0 36H48M48 36V10H100M48 36H112M48 36V62H100',
    nodes: [
      [12, 36],
      [48, 36],
      [100, 10],
      [100, 36],
      [100, 62],
    ],
    keys: ['technical-workshops', 'seminars', 'research'],
  },
  {
    title: 'Build and publish',
    // Pieces put on top of each other.
    lines:
      'M0 36H28M84 36H112M14 46H98V66H14ZM28 46V26H84V46M42 26V6H70V26M42 46V66M70 46V66M56 26V46',
    nodes: [
      [28, 36],
      [84, 36],
      [56, 6],
    ],
    keys: ['hackathons', 'publications', 'professional-development'],
  },
  {
    title: 'Meet and compete',
    // Everybody is linked to everybody.
    lines: 'M0 36H112M14 36L56 10L98 36L56 62ZM56 10V62',
    nodes: [
      [14, 36],
      [56, 10],
      [98, 36],
      [56, 62],
    ],
    keys: ['community-activities', 'networking', 'competitions'],
  },
] as const;

/**
 * What a member can do here: three cards that turn over and show what is in each group. The words
 * come from the About content, like the cards there.
 */
export function Pillars({ activities }: { activities: AboutActivity[] }) {
  const byKey = new Map(activities.map((activity) => [activity.key, activity]));
  const cards = PILLARS.map(({ keys, ...card }) => ({
    ...card,
    items: keys.flatMap((key) => byKey.get(key) ?? []),
  })).filter(({ items }) => items.length > 0);

  return (
    <section className="page-container flex flex-col gap-xl">
      <h2 className="quiet w-fit type-display text-balance text-primary">
        What you can do here
      </h2>
      <div className="quiet grid gap-md md:grid-cols-3 lg:gap-lg">
        {cards.map(({ title, lines, nodes, items }, index) => (
          <Reveal key={title} index={index}>
            <FlipCard
              title={title}
              drawing={<Drawing lines={lines} nodes={nodes} />}
            >
              <dl className="flex h-full flex-col justify-between gap-md">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-col gap-xs not-first:border-t not-first:border-border not-first:pt-md"
                  >
                    <dt className="type-h3 text-primary">{item.title}</dt>
                    {item.description && (
                      <dd className="type-body text-pretty text-secondary">
                        {item.description}
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            </FlipCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/**
 * Drawn like the hero's circuit: thin lines that meet in square nodes. The line comes in from one side
 * of the card and leaves at the other, at the middle of the drawing.
 */
function Drawing({
  lines,
  nodes,
}: {
  lines: string;
  nodes: readonly (readonly [number, number])[];
}) {
  return (
    <div className="flex items-center text-primary-500">
      <span className="h-0.5 flex-1 bg-linear-to-r from-transparent to-current" />
      <svg
        viewBox="0 0 112 72"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        className="h-24 shrink-0"
      >
        <path d={lines} />
        {nodes.map(([x, y]) => (
          <rect
            key={`${x} ${y}`}
            x={x - 3.5}
            y={y - 3.5}
            width={7}
            height={7}
            fill="currentColor"
            stroke="none"
          />
        ))}
      </svg>
      <span className="h-0.5 flex-1 bg-linear-to-l from-transparent to-current" />
    </div>
  );
}
