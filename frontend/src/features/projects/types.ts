import type { Byline, Contributor } from '@/features/members/types';
import type { MyContent } from '@/features/submissions/hooks/use-content';
import type { SubmissionStatus } from '@/features/submissions/types';

export interface NamedSlug {
  slug: string;
  name: string;
}

export interface ProjectCategory extends NamedSlug {
  id: string;
}

interface ProjectFacts {
  slug: string;
  title: string;
  summary: string;
  description: string | null;
  coverUrl: string | null;
  repoUrl: string | null;
  demoUrl: string | null;
  startedAt: string | null;
  completedAt: string | null;
  techStack: string[];
}

/** Backend `PublicProjectDto`. */
export interface Project extends ProjectFacts {
  category: NamedSlug;
  team: (Byline & { role: string | null })[];
}

export interface ProjectList {
  items: Project[];
  nextCursor: string | null;
  total: number;
}

export interface ProjectFilterOptions {
  years: number[];
  categories: NamedSlug[];
  members: NamedSlug[];
}

/** Backend `ProjectRecordDto`: for its author and for reviewers. */
export interface ProjectRecord extends ProjectFacts {
  id: string;
  category: ProjectCategory;
  team: Contributor[];
  status: SubmissionStatus;
}

export type MyProject = ProjectRecord & MyContent;
