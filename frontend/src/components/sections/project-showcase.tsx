import { ProjectTeaser } from '@/features/projects/components/public/project-teaser';
import type { Project } from '@/features/projects/types';
import { SectionHeading } from './section-heading';

/** HOME-08: what members built, with the team linked to their profiles. The first one leads. */
export function ProjectShowcase({ projects }: { projects: Project[] }) {
  if (projects.length === 0) return null;
  const [first, ...rest] = projects;
  return (
    <section className="page-container flex flex-col gap-xl lg:gap-2xl">
      <SectionHeading
        title="Built by our members"
        links={[{ href: '/innovations', label: 'All projects' }]}
      />
      <ProjectTeaser project={first} isLead />
      {rest.length > 0 && (
        <ul className="grid gap-x-3xl gap-y-xl lg:grid-cols-2">
          {rest.map((project) => (
            <li key={project.slug}>
              <ProjectTeaser project={project} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
