import { IconTile } from '@/components/shared/icon-tile';
import { TextLink } from '@/components/ui/text-link';
import { ProjectIcon } from '../../category-icon';
import { projectPeriod } from '../../period';
import type { Project } from '../../types';

/** MEM-11: the projects of one member on their profile. */
export function ProjectListing({ projects }: { projects: Project[] }) {
  return (
    <ul className="flex flex-col">
      {projects.map((one) => (
        <li key={one.slug} className="flex gap-md border-t border-border py-md">
          <IconTile size="sm">
            <ProjectIcon category={one.category.slug} className="size-5" />
          </IconTile>
          <div className="flex min-w-0 flex-col gap-xs">
            <h3 className="type-h4 break-words text-primary">{one.title}</h3>
            <p className="type-small text-secondary tabular-nums">
              {[one.category.name, projectPeriod(one)]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <p className="max-w-[65ch] type-body break-words text-secondary">
              {one.summary}
            </p>
            {(one.demoUrl || one.repoUrl) && (
              <p className="flex flex-wrap gap-md type-small">
                {one.demoUrl && (
                  <TextLink href={one.demoUrl}>
                    Try it<span className="sr-only">: {one.title}</span>
                  </TextLink>
                )}
                {one.repoUrl && (
                  <TextLink href={one.repoUrl}>
                    Code<span className="sr-only"> of {one.title}</span>
                  </TextLink>
                )}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
