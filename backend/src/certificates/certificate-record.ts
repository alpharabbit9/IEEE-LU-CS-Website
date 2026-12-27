import type { Prisma } from '../generated/prisma/client.js';

export const WITH_NAMES = {
  member: { select: { fullName: true } },
  event: { select: { title: true } },
  achievement: { select: { title: true } },
} satisfies Prisma.CertificateInclude;

export type CertificateRow = Prisma.CertificateGetPayload<{
  include: typeof WITH_NAMES;
}>;

/** What it was issued for, in words. */
export const occasionOf = ({ event, achievement }: CertificateRow) =>
  event?.title ?? achievement?.title ?? null;
