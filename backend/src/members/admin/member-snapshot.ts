import { isDeepStrictEqual } from 'node:util';
import { toDateText } from '../../common/dates.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { LINKS_SELECT } from '../member-links.js';

export const RECORD_INCLUDE = {
  membershipStatus: { select: { id: true, code: true } },
  links: LINKS_SELECT,
} satisfies Prisma.MemberInclude;

export type MemberRecord = Prisma.MemberGetPayload<{
  include: typeof RECORD_INCLUDE;
}>;

/** Private columns: the audit log says that they changed, never what they hold (AGENTS.md §10). */
const PRIVATE_FIELDS = ['email', 'phone', 'studentId', 'ieeeId'] as const;

function publicValues(
  row: MemberRecord,
): Record<string, Prisma.InputJsonValue | null> {
  return {
    fullName: row.fullName,
    preferredName: row.preferredName,
    bio: row.bio,
    university: row.university,
    department: row.department,
    batch: row.batch,
    section: row.section,
    joiningDate: toDateText(row.joiningDate),
    ieeeMembershipStatus: row.ieeeMembershipStatus,
    ieeeCsMembershipStatus: row.ieeeCsMembershipStatus,
    links: row.links.map(({ url }) => url),
  };
}

/** The before/after pair of an edit, holding only the fields that changed; null when none did. */
export function memberChanges(
  before: MemberRecord,
  after: MemberRecord,
): { before: Prisma.InputJsonObject; after: Prisma.InputJsonObject } | null {
  const [old, now] = [publicValues(before), publicValues(after)];
  const changed = Object.keys(now).filter(
    (field) => !isDeepStrictEqual(old[field], now[field]),
  );
  const privateFields = PRIVATE_FIELDS.filter(
    (field) => before[field] !== after[field],
  );
  if (changed.length === 0 && privateFields.length === 0) return null;
  const pick = (values: typeof now) =>
    Object.fromEntries(changed.map((field) => [field, values[field]]));
  return {
    before: pick(old),
    after: {
      ...pick(now),
      ...(privateFields.length > 0 && { privateDetails: privateFields }),
    },
  };
}
