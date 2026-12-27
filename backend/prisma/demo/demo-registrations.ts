import { DEMO_EVENT_IDS, DEMO_EVENTS, demoStart } from './demo-events.js';
import { demoId, type Tx } from './demo-ids.js';
import { DEMO_PEOPLE } from './demo-members.js';
import { daysBefore } from './demo-submissions.js';

/** One event for each state a registration can be in; days count from today. */
const REGISTRATIONS = [
  // Open, with places left.
  { event: 'hackathon', capacity: 40, opens: -7, signUps: 14 },
  // Full.
  { event: 'cloud-day', capacity: 10, opens: -9, signUps: 10 },
  // Coming soon.
  { event: 'career-talk', capacity: 120, opens: 9, signUps: 0 },
  // Closed early.
  {
    event: 'mobile-development',
    capacity: 30,
    opens: -20,
    closes: -1,
    signUps: 6,
  },
];

/** Members first, then guests: both can register (EVT-14). */
export async function loadRegistrations(tx: Tx, today: Date): Promise<void> {
  let number = 0;
  for (const { event, capacity, opens, closes, signUps } of REGISTRATIONS) {
    const index = DEMO_EVENTS.findIndex(({ key }) => key === event);
    const eventId = DEMO_EVENT_IDS[index];
    await tx.event.update({
      where: { id: eventId },
      data: {
        capacity,
        registrationEnabled: true,
        registrationOpenAt: daysBefore(today, -opens),
        registrationCloseAt:
          closes === undefined
            ? daysBefore(demoStart(DEMO_EVENTS[index], today), 1)
            : daysBefore(today, -closes),
      },
    });
    await tx.eventRegistration.createMany({
      data: Array.from({ length: signUps }, (_, place) => {
        number += 1;
        const member = place < 5 ? DEMO_PEOPLE[place] : undefined;
        return {
          id: demoId('registration', number),
          eventId,
          memberId: member ? demoId('member', place + 1) : null,
          name: member?.[0] ?? `Example Guest ${place - 4}`,
          email: `registration-${number}@example.org`,
          department: 'Computer Science & Engineering',
          batch: String(member?.[1] ?? 61),
          registeredAt: daysBefore(today, 6 - place * 0.3),
        };
      }),
    });
  }
}
