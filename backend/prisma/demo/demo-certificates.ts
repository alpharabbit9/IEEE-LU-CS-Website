import {
  DEFAULT_TITLES,
  typeOfRole,
} from '../../src/certificates/certificate-types.js';
import { DEMO_EVENT_IDS } from './demo-events.js';
import { DEMO_ACTOR, demoId, type Tx } from './demo-ids.js';
import { DEMO_MEMBER_IDS } from './demo-members.js';

/**
 * Real codes are random. These are fixed on purpose, so that the address of an example can be written
 * down in a review checklist and still works after loading again. The last one is revoked.
 */
const demoCode = (number: number) => `DEM0${String(number).padStart(22, '0')}`;

/** For everyone at the two latest events that are over, and for the first four achievements. */
export async function loadCertificates(tx: Tx, today: Date): Promise<void> {
  const events = await tx.event.findMany({
    where: { id: { in: DEMO_EVENT_IDS }, endAt: { lt: today } },
    orderBy: { startAt: 'desc' },
    take: 2,
    select: { id: true },
  });
  const participations = await tx.eventParticipation.findMany({
    where: {
      eventId: { in: events.map(({ id }) => id) },
      memberId: { in: DEMO_MEMBER_IDS },
    },
    orderBy: [{ eventId: 'asc' }, { memberId: 'asc' }],
    include: { role: true, event: true },
  });
  const achievements = await tx.achievement.findMany({
    where: { id: { in: [1, 2, 3, 4].map((n) => demoId('achievement', n)) } },
    orderBy: { id: 'asc' },
  });
  const sources = [
    ...achievements.map(({ id, memberId, achievementDate }) => ({
      memberId,
      certificateType: 'ACHIEVEMENT' as const,
      achievementId: id,
      issueDate: achievementDate,
    })),
    ...participations.map(({ id, memberId, eventId, event, role }) => ({
      memberId: memberId!,
      certificateType: typeOfRole(role.code),
      participationId: id,
      eventId,
      issueDate: event.endAt,
    })),
  ];
  await tx.certificate.createMany({
    data: sources.map((source, index) => ({
      id: demoId('certificate', index + 1),
      ...source,
      title: DEFAULT_TITLES[source.certificateType],
      issuedBy: DEMO_ACTOR,
      verificationCode: demoCode(index + 1),
      ...(index === sources.length - 1 && {
        revokedAt: today,
        revokedBy: DEMO_ACTOR,
        revocationReason: 'Example of a revoked certificate.',
      }),
    })),
  });
}

/** Also those issued by hand for a demo person, a demo event or an achievement of either. */
export async function removeCertificates(tx: Tx): Promise<void> {
  await tx.certificate.deleteMany({
    where: {
      OR: [
        { memberId: { in: DEMO_MEMBER_IDS } },
        { eventId: { in: DEMO_EVENT_IDS } },
      ],
    },
  });
}
