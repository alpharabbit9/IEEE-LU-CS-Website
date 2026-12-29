import Link from 'next/link';
import { Fragment } from 'react';
import { Photo } from '@/components/shared/photo';
import { TextLink } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import type { Project } from '../../types';

/** A project in short, for Home. Its title leads to the full card among the innovations. */
export function ProjectTeaser({
  project,
  isLead = false,
}: {
  project: Project;
  /** The large one: its picture takes two thirds of the row. */
  isLead?: boolean;
}) {
  const { slug, title, summary, category, coverUrl, team, techStack } = project;
  const tech = techStack.join(', ');
  return (
    <article
      className={cn(
        'grid',
        isLead
          ? 'gap-lg lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-3xl'
          : 'grid-cols-[7rem_minmax(0,1fr)] items-start gap-md sm:grid-cols-2 sm:gap-lg',
      )}
    >
      <Link
        href={`/innovations#${slug}`}
        // The title beside it is the same link.
        aria-hidden
        tabIndex={-1}
        className={cn(
          'relative block overflow-hidden rounded-sm',
          coverUrl ? 'bg-border' : 'inverse-surface',
          isLead ? 'aspect-video lg:aspect-2/1' : 'aspect-square sm:aspect-4/3',
        )}
      >
        {coverUrl ? (
          <Photo
            src={coverUrl}
            sizes={
              isLead
                ? '(min-width: 64rem) 65vw, 95vw'
                : '(min-width: 64rem) 24vw, (min-width: 40rem) 46vw, 7rem'
            }
          />
        ) : (
          // Without a picture: what it is made of.
          <span
            className={cn(
              'absolute inset-0 flex items-end p-sm type-small sm:p-lg sm:type-h2',
              isLead && 'p-lg type-h2',
            )}
          >
            {tech || category.name}
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-col items-start gap-md">
        <h3
          className={cn(
            'text-balance break-words text-primary',
            isLead ? 'type-h1' : 'type-h2',
          )}
        >
          <Link
            href={`/innovations#${slug}`}
            className="decoration-primary-500 decoration-2 underline-offset-4 hover:underline"
          >
            {title}
          </Link>
        </h3>
        <p className="type-body-lg break-words text-pretty text-secondary">
          {summary}
        </p>
        {tech && coverUrl && (
          <p className="type-body text-secondary">Made with {tech}</p>
        )}
        {team.length > 0 && (
          <p className="type-body leading-loose text-secondary">
            By{' '}
            {team.map((person, index) => (
              <Fragment key={person.slug ?? `${person.fullName}-${index}`}>
                {index > 0 && (index === team.length - 1 ? ' and ' : ', ')}
                {person.slug ? (
                  <TextLink href={`/members/${person.slug}`} className="py-sm">
                    {person.fullName}
                  </TextLink>
                ) : (
                  person.fullName
                )}
              </Fragment>
            ))}
          </p>
        )}
      </div>
    </article>
  );
}
