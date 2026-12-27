import { Reveal } from '@/components/shared/reveal';
import { activityIcon } from '@/features/about/components/activity-cards';
import type { AboutActivity } from '@/features/about/types';
import { ScrollLine } from './scroll-line';

/** design.md §13.3: the nine "What We Do" items (ABT-03) in three groups (ADR 0018 §2). */
const PILLARS = [
  {
    title: 'Technical Growth',
    role: 'Learn new skills and go deeper.',
    keys: ['technical-workshops', 'seminars', 'research'],
  },
  {
    title: 'Career & Projects',
    role: 'Build, publish and prepare for work.',
    keys: ['hackathons', 'publications', 'professional-development'],
  },
  {
    title: 'Community',
    role: 'Meet people and take part.',
    keys: ['community-activities', 'networking', 'competitions'],
  },
] as const;

/** "Why join" (design.md §9 Pillar card). Names come from the About content, like the cards there. */
export function Pillars({ activities }: { activities: AboutActivity[] }) {
  const byKey = new Map(activities.map((activity) => [activity.key, activity]));

  return (
    <section className="page-container flex flex-col gap-xl">
      <h2 className="max-w-[20ch] type-h1 text-balance text-primary">
        Three good reasons to join
      </h2>
      <div className="flex flex-col">
        <ScrollLine />
        <ol className="grid divide-border max-lg:divide-y lg:grid-cols-3 lg:divide-x">
          {PILLARS.map(({ title, role, keys }, index) => (
            <Reveal
              as="li"
              key={title}
              index={index}
              className="group flex flex-col gap-md py-xl lg:px-xl lg:first:pl-0 lg:last:pr-0"
            >
              <span
                aria-hidden
                className="type-display text-border-strong transition-colors duration-slow group-hover:text-primary"
              >
                {`0${index + 1}`}
              </span>
              <div className="flex flex-col gap-xs">
                <h3 className="type-h3 text-primary">{title}</h3>
                <p className="type-body text-secondary">{role}</p>
              </div>
              <ul className="mt-sm flex flex-col gap-sm">
                {keys.flatMap((key) => {
                  const activity = byKey.get(key);
                  if (!activity) return [];
                  const Icon = activityIcon(key);
                  return (
                    <li
                      key={key}
                      className="flex items-center gap-sm type-body text-primary"
                    >
                      <span
                        aria-hidden
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-50 text-on-primary transition-colors duration-base group-hover:bg-primary-500"
                      >
                        <Icon strokeWidth={1.5} className="size-5" />
                      </span>
                      {activity.title}
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
