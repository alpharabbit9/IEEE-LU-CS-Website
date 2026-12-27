import type { Prisma } from '../../generated/prisma/client.js';
import type { SubmissionStatus } from '../../submissions/submission-status.js';
import type { PostRecordDto } from './dto/post.dto.js';

export const WITH_TYPE_AND_TAGS = {
  type: { select: { id: true, code: true, name: true } },
  tags: {
    select: { tag: { select: { slug: true, name: true } } },
    orderBy: { tag: { slug: 'asc' } },
  },
} satisfies Prisma.PostInclude;

export type PostRow = Prisma.PostGetPayload<{
  include: typeof WITH_TYPE_AND_TAGS;
}>;

export const toRecord = (
  row: PostRow,
  clean: (html: string) => string,
): PostRecordDto => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  type: row.type,
  excerpt: row.excerpt,
  body: clean(row.body),
  coverUrl: row.coverUrl,
  tags: row.tags.map(({ tag }) => tag.name),
  readingTimeMinutes: row.readingTimeMinutes,
  status: row.status as SubmissionStatus,
});

/** For the audit log, which names a changed body by its opening instead of repeating the article. */
export const toSnapshot = (row: PostRow) => ({
  title: row.title,
  type: row.type.name,
  tags: row.tags.map(({ tag }) => tag.name).join(', '),
  text: row.excerpt,
  length: row.body.length,
});
