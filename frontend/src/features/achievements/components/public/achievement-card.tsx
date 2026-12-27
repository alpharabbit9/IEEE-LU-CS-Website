import Link from 'next/link';
import { IconTile } from '@/components/shared/icon-tile';
import { Badge } from '@/components/ui/badge';
import { CARD } from '@/components/ui/card';
import { TextLink } from '@/components/ui/text-link';
import { MemberAvatar } from '@/features/members/components/member-avatar';
import { projectHref } from '@/features/projects/public-projects';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { CategoryIcon } from '../../category-icon';
import type { AchievementCardData } from '../../types';

/** ACH-03, SUB-06: what was achieved, and who did it, linked to their profile. */
export function AchievementCard({
  achievement,
}: {
  achievement: AchievementCardData;
}) {
  const { author, category, title, rank, eventName, issuer } = achievement;
  const occasion = [eventName, issuer !== eventName && issuer].filter(Boolean);
  return (
    <article
      id={achievement.id}
      className={cn(
        CARD,

        'scroll-mt-24 flex flex-1 flex-col gap-md p-lg',
      )}
    >
      <div className="flex items-start justify-between gap-md">
        <IconTile>
          <CategoryIcon slug={category.slug} className="size-6" />
        </IconTile>
        <Badge>{category.name}</Badge>
      </div>
      <div className="flex flex-1 flex-col gap-xs">
        {rank && (
          <p className="type-small font-medium text-secondary">{rank}</p>
        )}
        <h2 className="type-h4 text-balance break-words text-primary">
          {title}
        </h2>
        {occasion.length > 0 && (
          <p className="type-body text-secondary">{occasion.join(', ')}</p>
        )}
        {achievement.description && (
          <p className="line-clamp-3 type-small text-secondary">
            {achievement.description}
          </p>
        )}
        {achievement.project && (
          <p className="type-small text-secondary">
            Project:{' '}
            <TextLink href={projectHref(achievement.project.slug, author.slug)}>
              {achievement.project.title}
            </TextLink>
          </p>
        )}
      </div>
      <div className="flex items-center gap-sm border-t border-border pt-md">
        <MemberAvatar
          name={author.fullName}
          photoUrl={author.photoUrl}
          sizes="40px"
          className="size-10 rounded-pill type-small"
        />
        <div className="flex min-w-0 flex-col">
          <Link
            href={`/members/${author.slug}`}
            className="truncate type-body font-medium text-primary decoration-primary-500 underline-offset-4 hover:underline"
          >
            {author.fullName}
          </Link>
          <time
            dateTime={achievement.achievementDate}
            className="type-small text-muted tabular-nums"
          >
            {formatDay(achievement.achievementDate)}
          </time>
        </div>
      </div>
    </article>
  );
}
