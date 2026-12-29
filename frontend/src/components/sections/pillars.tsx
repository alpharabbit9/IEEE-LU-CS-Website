import type { AboutActivity } from '@/features/about/types';

/** design.md §13.3: the nine "What We Do" items (ABT-03) in three groups (ADR 0018 §2). */
const PILLARS = [
  {
    title: 'Learn',
    keys: ['technical-workshops', 'seminars', 'research'],
  },
  {
    title: 'Build and publish',
    keys: ['hackathons', 'publications', 'professional-development'],
  },
  {
    title: 'Meet and compete',
    keys: ['community-activities', 'networking', 'competitions'],
  },
] as const;

/** What a member can do here. The words come from the About content, like the cards there. */
export function Pillars({ activities }: { activities: AboutActivity[] }) {
  const byKey = new Map(activities.map((activity) => [activity.key, activity]));

  return (
    <section className="page-container flex flex-col gap-xl lg:gap-2xl">
      <h2 className="type-display text-balance text-primary">
        What you can do here
      </h2>
      <div className="flex flex-col gap-xl lg:gap-2xl">
        {PILLARS.map(({ title, keys }) => (
          <div
            key={title}
            className="grid gap-md border-t border-border pt-lg lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:gap-3xl"
          >
            <h3 className="type-h2 text-primary">{title}</h3>
            <dl className="grid gap-x-xl gap-y-md sm:grid-cols-3">
              {keys.flatMap((key) => {
                const activity = byKey.get(key);
                if (!activity) return [];
                return (
                  <div key={key} className="flex flex-col sm:gap-xs">
                    <dt className="type-h3 text-primary">{activity.title}</dt>
                    {activity.description && (
                      <dd className="max-w-[36ch] type-body-lg text-pretty text-secondary">
                        {activity.description}
                      </dd>
                    )}
                  </div>
                );
              })}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
