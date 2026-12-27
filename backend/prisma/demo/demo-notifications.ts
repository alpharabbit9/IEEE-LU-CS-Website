import { demoId, type Tx } from './demo-ids.js';
import { daysBefore } from './demo-submissions.js';

const EXAMPLES = [
  [
    'SUBMISSION_APPROVED',
    'Example: your post was approved',
    'It is on the website now.',
    0.1,
    false,
  ],
  [
    'SUBMISSION_RETURNED',
    'Example: your project was returned',
    'Please add a sentence about how it was tested.',
    1,
    false,
  ],
  [
    'SUBMISSION_APPROVED',
    'Example: your achievement was approved',
    'It is on your profile now.',
    6,
    true,
  ],
] as const;

const ACCOUNTS_AT_MOST = 100;

/** For everybody who can open the dashboard, so that the bell has something to show. */
export async function loadNotifications(tx: Tx, today: Date): Promise<void> {
  const accounts = await tx.userRole.findMany({
    distinct: ['userId'],
    select: { userId: true },
    orderBy: { userId: 'asc' },
    take: ACCOUNTS_AT_MOST,
  });
  await tx.notification.createMany({
    data: accounts.flatMap(({ userId }, account) =>
      EXAMPLES.map(([type, title, message, days, isRead], index) => ({
        id: demoId('notification', account * EXAMPLES.length + index + 1),
        userId,
        type,
        title,
        message,
        createdAt: daysBefore(today, days),
        readAt: isRead ? daysBefore(today, days - 1) : null,
      })),
    ),
  });
}

export async function removeNotifications(tx: Tx): Promise<void> {
  await tx.notification.deleteMany({
    where: {
      id: {
        in: Array.from(
          { length: ACCOUNTS_AT_MOST * EXAMPLES.length },
          (_, index) => demoId('notification', index + 1),
        ),
      },
    },
  });
}
