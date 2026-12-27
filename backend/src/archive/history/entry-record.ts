import type { Prisma } from '../../generated/prisma/client.js';
import { toDateText } from '../../common/dates.js';
import type { LinkKind } from './dto/history.dto.js';

const TITLE = { select: { id: true, title: true } } as const;

export const RECORD = {
  event: TITLE,
  project: TITLE,
  achievement: TITLE,
  publication: TITLE,
  session: { select: { id: true, name: true } },
} satisfies Prisma.HistoryEntryInclude;

export type EntryRecord = Prisma.HistoryEntryGetPayload<{
  include: typeof RECORD;
}>;

/** The column of each kind. */
export const LINK_FIELDS = {
  EVENT: 'eventId',
  SESSION: 'sessionId',
  PROJECT: 'projectId',
  ACHIEVEMENT: 'achievementId',
  PUBLICATION: 'publicationId',
} as const satisfies Record<LinkKind, keyof EntryRecord>;

export function linkedRecords(
  entry: EntryRecord,
): { kind: LinkKind; id: string; title: string }[] {
  const { event, session, project, achievement, publication } = entry;
  return [
    event && { kind: 'EVENT' as const, ...event },
    session && {
      kind: 'SESSION' as const,
      id: session.id,
      title: session.name,
    },
    project && { kind: 'PROJECT' as const, ...project },
    achievement && { kind: 'ACHIEVEMENT' as const, ...achievement },
    publication && { kind: 'PUBLICATION' as const, ...publication },
  ].filter((link) => link !== null);
}

/** What the audit log compares. */
export const entrySnapshot = (entry: EntryRecord) => ({
  title: entry.title,
  description: entry.description,
  date: toDateText(entry.entryDate),
  image: entry.imageUrl,
  links: linkedRecords(entry)
    .map(({ title }) => title)
    .join(', '),
});
