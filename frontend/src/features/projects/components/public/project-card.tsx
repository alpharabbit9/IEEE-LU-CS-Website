import { CodeXml, ExternalLink, Plus } from 'lucide-react';
import { CoverImage } from '@/components/shared/cover-image';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Byline } from '@/features/members/components/byline';
import { cn } from '@/lib/utils';
import { ProjectIcon } from '../../category-icon';
import { projectPeriod } from '../../period';
import type { Project } from '../../types';

/** INN-01, INN-02. There is no page per project, so the card holds all of it. */
export function ProjectCard({
  project,
  headingLevel: Heading = 'h2',
  isWide = false,
}: {
  project: Project;
  headingLevel?: 'h2' | 'h3';
  /** Picture beside the text on large screens: for the first project of a page. */
  isWide?: boolean;
}) {
  const { category, team, techStack, description, repoUrl, demoUrl } = project;
  const icon = <ProjectIcon category={category.slug} className="size-6" />;
  return (
    <article
      id={project.slug}
      className={cn(
        CARD,
        'group flex w-full scroll-mt-32 flex-col overflow-hidden target:ring-2 target:ring-primary-500',
        isWide && 'lg:flex-row',
      )}
    >
      <div
        className={cn(
          'relative aspect-video shrink-0 overflow-hidden',
          isWide && 'lg:aspect-auto lg:w-1/2',
        )}
      >
        <CoverImage
          url={project.coverUrl}
          motif="circuit"
          icon={icon}
          priority={isWide}
          sizes={
            isWide
              ? '(min-width: 64rem) 600px, 90vw'
              : '(min-width: 40rem) 45vw, 90vw'
          }
          className="transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-105"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-md p-lg">
        <div className="flex flex-wrap items-center gap-sm">
          <Badge variant="accent">{category.name}</Badge>
          <span className="type-small text-muted tabular-nums">
            {projectPeriod(project)}
          </span>
        </div>
        <div className="flex flex-col gap-xs">
          <Heading className="type-h3 text-balance break-words text-primary">
            {project.title}
          </Heading>
          <p className="type-body break-words text-pretty text-secondary">
            {project.summary}
          </p>
        </div>
        {techStack.length > 0 && (
          <ul aria-label="Built with" className="flex flex-wrap gap-xs">
            {techStack.map((name) => (
              <li key={name}>
                <Badge>{name}</Badge>
              </li>
            ))}
          </ul>
        )}
        {description && (
          <details className="group/more">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-xs type-small font-medium text-primary [&::-webkit-details-marker]:hidden">
              <Plus
                aria-hidden
                strokeWidth={1.5}
                className="size-4 transition-[rotate] duration-base ease-out group-open/more:rotate-45"
              />
              How it works
              <span className="sr-only">: {project.title}</span>
            </summary>
            <p className="pt-sm type-small break-words whitespace-pre-wrap text-secondary">
              {description}
            </p>
          </details>
        )}
        <ul
          aria-label="Team"
          className="mt-auto grid gap-md border-t border-border pt-md sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]"
        >
          {team.map((person, index) => (
            <li key={person.slug ?? `${person.fullName}-${index}`}>
              <Byline author={person}>
                {person.role && (
                  <span className="truncate type-small text-muted">
                    {person.role}
                  </span>
                )}
              </Byline>
            </li>
          ))}
        </ul>
        {(repoUrl || demoUrl) && (
          <div className="flex flex-wrap gap-sm">
            {demoUrl && (
              <a
                href={demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClassName('primary')}
              >
                <ExternalLink
                  aria-hidden
                  strokeWidth={1.5}
                  className="size-5"
                />
                Try it
                <span className="sr-only">
                  : {project.title} (opens in a new tab)
                </span>
              </a>
            )}
            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClassName('secondary')}
              >
                <CodeXml aria-hidden strokeWidth={1.5} className="size-5" />
                Code
                <span className="sr-only">
                  {' '}
                  of {project.title} (opens in a new tab)
                </span>
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
