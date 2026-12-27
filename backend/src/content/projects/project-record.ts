import { toDateText } from '../../common/dates.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { SubmissionStatus } from '../../submissions/submission-status.js';
import type { ProjectRecordDto } from './dto/project.dto.js';

export const FULL_PROJECT = {
  category: { select: { id: true, slug: true, name: true } },
  team: {
    select: { memberId: true, externalName: true, role: true },
    orderBy: { displayOrder: 'asc' },
  },
  tags: {
    select: { tag: { select: { slug: true, name: true } } },
    orderBy: { tag: { slug: 'asc' } },
  },
} satisfies Prisma.ProjectInclude;

export type ProjectRow = Prisma.ProjectGetPayload<{
  include: typeof FULL_PROJECT;
}>;

/** What the form, the review and the page have in common. */
export const describeProject = (row: ProjectRow) => ({
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  description: row.description,
  coverUrl: row.coverUrl,
  repoUrl: row.repoUrl,
  demoUrl: row.demoUrl,
  startedAt: toDateText(row.startedAt),
  completedAt: toDateText(row.completedAt),
  techStack: row.tags.map(({ tag }) => tag.name),
});

/** `names` in the order of the team. */
export const toRecord = (
  row: ProjectRow,
  names: readonly string[],
): ProjectRecordDto => ({
  ...describeProject(row),
  id: row.id,
  category: row.category,
  team: row.team.map(({ memberId, role }, index) => ({
    memberId,
    name: names[index],
    role,
  })),
  status: row.status as SubmissionStatus,
});

/** For the audit log. */
export const toSnapshot = (row: ProjectRow, names: readonly string[]) => {
  const { slug, techStack, ...columns } = describeProject(row);
  void slug; // An address never changes, so the log has no use for it.
  return {
    ...columns,
    category: row.category.name,
    techStack: techStack.join(', '),
    team: names
      .map((name, index) => {
        const { role } = row.team[index];
        return role ? `${name} (${role})` : name;
      })
      .join(', '),
  };
};
