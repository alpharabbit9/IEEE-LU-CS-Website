import type { ContentType } from '../../src/submissions/content-adapter.js';
import { DEMO_ACTOR, demoId, type Tx } from './demo-ids.js';

export type DemoStatus = 'APPROVED' | 'SUBMITTED' | 'UNDER_REVIEW';

/** The columns a review leaves on approved content. */
export const reviewedAt = (status: DemoStatus, date: Date) =>
  status === 'APPROVED'
    ? { reviewedBy: DEMO_ACTOR, publishedAt: date }
    : undefined;

/** The review record of one piece of demo content; `number` is unique across all kinds. */
export async function submitted(
  tx: Tx,
  one: {
    number: number;
    contentType: ContentType;
    contentId: string;
    person: number;
    status: DemoStatus;
    date: Date;
  },
): Promise<void> {
  const { status, date } = one;
  await tx.submission.create({
    data: {
      id: demoId('submission', one.number),
      contentType: one.contentType,
      contentId: one.contentId,
      authorMemberId: demoId('member', one.person),
      status,
      submittedAt: date,
      ...(status === 'APPROVED' && {
        reviewedBy: DEMO_ACTOR,
        reviewedAt: date,
      }),
      history: {
        create: { toStatus: status, changedBy: DEMO_ACTOR, changedAt: date },
      },
    },
  });
}

export const daysBefore = (today: Date, days: number): Date =>
  new Date(today.getTime() - days * 86_400_000);
