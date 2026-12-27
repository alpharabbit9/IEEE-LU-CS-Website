import { DEMO_ACTOR, demoId, type Tx } from './demo-ids.js';
import { daysBefore } from './demo-submissions.js';

/** What visitors sent: fills the queues of the dashboard. Everybody here is made up. */
const APPLICANTS = [
  ['Example Applicant One', 'SUBMITTED', 1, 'Web development, open source'],
  ['Example Applicant Two', 'SUBMITTED', 2, 'Competitive programming'],
  ['Example Applicant Three', 'UNDER_REVIEW', 5, 'Machine learning, research'],
  ['Example Applicant Four', 'REJECTED', 16, 'Networking'],
] as const;

const MESSAGES = [
  [
    'Example Visitor',
    'NEW',
    0,
    'Can students of other universities join the hackathon?',
    'Two of my friends study elsewhere and would like to be on our team. Is that possible?',
  ],
  [
    'Example Company',
    'NEW',
    1,
    'A workshop together',
    'We would like to offer a one-day workshop on testing. Who can we talk to?',
  ],
  [
    'Example Teacher',
    'READ',
    4,
    'A visit with my school class',
    'Thirty pupils of grade ten would like to see how programmers work.',
  ],
  [
    'Example Student',
    'RESOLVED',
    12,
    'My name on a certificate',
    'There is a typing mistake in my name. Can it be corrected?',
  ],
] as const;

const ids = (
  kind: 'application' | 'message',
  rows: readonly unknown[],
): string[] => rows.map((_, index) => demoId(kind, index + 1));

export async function loadInbox(tx: Tx, today: Date): Promise<void> {
  await tx.application.createMany({
    data: APPLICANTS.map(([name, status, days, interests], index) => {
      const reviewed = status !== 'SUBMITTED';
      return {
        id: demoId('application', index + 1),
        name,
        email: `applicant-${index + 1}@example.org`,
        phone: '+880 1700-000000',
        studentId: `EXAMPLE-${index + 1}`,
        department: 'Computer Science & Engineering',
        batch: '62',
        interests,
        motivation:
          'Example text: I would like to learn together with others and help to organise events.',
        status,
        reviewedBy: reviewed ? DEMO_ACTOR : null,
        reviewedAt: reviewed ? daysBefore(today, days - 2) : null,
        reviewNotes:
          status === 'REJECTED' ? 'Example note: applied twice.' : null,
        createdAt: daysBefore(today, days),
      };
    }),
  });
  await tx.contactMessage.createMany({
    data: MESSAGES.map(([name, status, days, subject, message], index) => ({
      id: demoId('message', index + 1),
      name,
      email: `visitor-${index + 1}@example.org`,
      subject,
      message,
      status,
      handledBy: status === 'NEW' ? null : DEMO_ACTOR,
      handledAt: status === 'NEW' ? null : daysBefore(today, days - 1),
      createdAt: daysBefore(today, days),
    })),
  });
}

export async function removeInbox(tx: Tx): Promise<void> {
  // An example application that was approved by hand keeps its new member: that is a real record now.
  await tx.application.deleteMany({
    where: { id: { in: ids('application', APPLICANTS) } },
  });
  await tx.contactMessage.deleteMany({
    where: { id: { in: ids('message', MESSAGES) } },
  });
}
