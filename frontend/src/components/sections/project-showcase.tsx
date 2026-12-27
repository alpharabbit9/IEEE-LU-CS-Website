import { Reveal } from '@/components/shared/reveal';
import { ProjectCard } from '@/features/projects/components/public/project-card';
import type { Project } from '@/features/projects/types';
import { SectionHeading } from './section-heading';

/** HOME-08: what members built, with the team linked to their profiles. */
export function ProjectShowcase({ projects }: { projects: Project[] }) {
  if (projects.length === 0) return null;
  const [first, ...rest] = projects;
  return (
    <section className="page-container flex flex-col gap-xl">
      <SectionHeading
        title="Built by our members"
        lead="Projects that left the lab"
        links={[{ href: '/innovations', label: 'Explore Member Showcase' }]}
      />
      <ul className="grid gap-lg md:grid-cols-2">
        <Reveal as="li" className="flex min-w-0 md:col-span-2">
          <ProjectCard project={first} headingLevel="h3" isWide />
        </Reveal>
        {rest.map((project, index) => (
          <Reveal
            as="li"
            key={project.slug}
            index={index}
            className="flex min-w-0 md:last:odd:col-span-2"
          >
            <ProjectCard project={project} headingLevel="h3" />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
