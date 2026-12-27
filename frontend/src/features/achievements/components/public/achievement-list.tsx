import { IconTile } from '@/components/shared/icon-tile';
import { formatDay } from '@/lib/dates';
import { CategoryIcon } from '../../category-icon';
import type { PublicAchievement } from '../../types';

/** MEM-08: the achievements of one member on their profile. */
export function AchievementListing({
  achievements,
}: {
  achievements: PublicAchievement[];
}) {
  return (
    <ul className="flex flex-col">
      {achievements.map((one) => (
        <li key={one.id} className="flex gap-md border-t border-border py-md">
          <IconTile size="sm">
            <CategoryIcon slug={one.category.slug} className="size-5" />
          </IconTile>
          <div className="flex min-w-0 flex-col gap-xs">
            <h3 className="type-h4 break-words text-primary">
              {one.rank ? `${one.rank}: ${one.title}` : one.title}
            </h3>
            <p className="type-small text-secondary tabular-nums">
              {[one.eventName, one.issuer !== one.eventName && one.issuer]
                .filter(Boolean)
                .map((part) => `${part} · `)}
              <time dateTime={one.achievementDate}>
                {formatDay(one.achievementDate)}
              </time>
            </p>
            {one.description && (
              <p className="max-w-[65ch] type-body break-words whitespace-pre-wrap text-secondary">
                {one.description}
              </p>
            )}
            {one.project && (
              <p className="type-small text-secondary">
                Project: {one.project.title}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
