import { chapterToday, toDateText } from '../../src/common/dates.js';
import { DEMO_ACTOR, demoId, type Tx } from './demo-ids.js';
import { DEMO_EVENT_IDS } from './demo-events.js';
import { DEMO_PEOPLE } from './demo-members.js';

/** Years back from the running session, the person, their title and team (slugs of the seed). */
const POSITIONS: [
  back: number,
  person: number,
  title: string,
  team?: string,
][] = [
  [2, 17, 'chairperson'],
  [2, 18, 'general-secretary'],
  [2, 6, 'technical-secretary', 'technical'],
  [2, 7, 'executive-member', 'research'],
  [1, 6, 'chairperson'],
  [1, 7, 'general-secretary'],
  [1, 1, 'technical-secretary', 'technical'],
  [1, 8, 'executive-member', 'events'],
  [1, 2, 'executive-member', 'technical'],
  [0, 1, 'chairperson'],
  [0, 8, 'vice-chairperson'],
  [0, 2, 'general-secretary'],
  [0, 9, 'treasurer'],
  [0, 10, 'technical-secretary', 'technical'],
  [0, 5, 'media-secretary', 'media'],
  [0, 3, 'research-secretary', 'research'],
  [0, 11, 'executive-member', 'events'],
  [0, 4, 'executive-member', 'events'],
  [0, 12, 'executive-member', 'technical'],
  [0, 14, 'executive-member', 'creative'],
];

const POSITION_IDS = POSITIONS.map((_, index) => demoId('position', index + 1));
const SESSION_IDS = [0, 1, 2].map((back) => demoId('session', back + 1));

/** A committee serves from July to June. Sessions that exist already are used as they are. */
export async function loadCommittee(tx: Tx, today: Date): Promise<void> {
  const [year, month] = toDateText(chapterToday(today))!.split('-').map(Number);
  const running = month >= 7 ? year : year - 1;
  const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
  const hasCurrent =
    (await tx.session.count({ where: { isCurrent: true } })) > 0;
  const sessions: { id: string; startDate: Date; endDate: Date }[] = [];
  for (const [back, id] of SESSION_IDS.entries()) {
    const from = running - back;
    const name = `${from}-${from + 1}`;
    sessions.push(
      (await tx.session.findUnique({ where: { name } })) ??
        (await tx.session.create({
          data: {
            id,
            name,
            startYear: from,
            endYear: from + 1,
            startDate: day(`${from}-07-01`),
            endDate: day(`${from + 1}-06-30`),
            isCurrent: back === 0 && !hasCurrent,
          },
        })),
    );
  }
  const titles = new Map(
    (await tx.positionTitle.findMany()).map(({ slug, id }) => [slug, id]),
  );
  const teams = new Map(
    (await tx.team.findMany()).map(({ slug, id }) => [slug, id]),
  );
  for (const [index, [back, person, title, team]] of POSITIONS.entries()) {
    const titleId = titles.get(title);
    // Titles belong to the chapter: one it renamed away simply has nobody here.
    if (!titleId) continue;
    const { id: sessionId, startDate, endDate } = sessions[back];
    await tx.position.create({
      data: {
        id: POSITION_IDS[index],
        memberId: demoId('member', person),
        positionTitleId: titleId,
        teamId: (team && teams.get(team)) ?? null,
        sessionId,
        startDate,
        endDate: back === 0 ? null : endDate,
      },
    });
  }
}

/** Run before the members go. A session a real position uses by now stays. */
export async function removeCommittee(tx: Tx): Promise<void> {
  await tx.position.deleteMany({
    where: {
      OR: [
        { id: { in: POSITION_IDS } },
        {
          memberId: { in: DEMO_PEOPLE.map((_, i) => demoId('member', i + 1)) },
        },
      ],
    },
  });
  await tx.session.deleteMany({
    where: { id: { in: SESSION_IDS }, positions: { none: {} } },
  });
}

/** Who took part in the events that are over. */
export async function loadParticipations(tx: Tx, today: Date): Promise<void> {
  const roles = new Map(
    (await tx.eventParticipationRole.findMany()).map(({ code, id }) => [
      code,
      id,
    ]),
  );
  const events = await tx.event.findMany({
    where: { id: { in: DEMO_EVENT_IDS }, endAt: { lt: today } },
    orderBy: { startAt: 'asc' },
    select: { id: true },
  });
  const participantId = roles.get('PARTICIPANT');
  if (!participantId) throw new Error('Run the seed first.');
  const role = (code: string) => roles.get(code) ?? participantId;
  const data = events.flatMap(({ id: eventId }, index) =>
    DEMO_PEOPLE.flatMap((_, person) => {
      // A fixed pattern, so every load gives the same people the same history.
      const mark = (person * 7 + index * 5) % 11;
      if (mark > 6) return [];
      const code =
        mark === 0 ? 'ORGANIZER' : mark === 1 ? 'VOLUNTEER' : 'PARTICIPANT';
      return [
        {
          eventId,
          memberId: demoId('member', person + 1),
          roleId: role(code),
          confirmedBy: DEMO_ACTOR,
          confirmedAt: today,
        },
      ];
    }),
  );
  await tx.eventParticipation.createMany({ data });
  await tx.event.updateMany({
    where: { id: { in: events.map(({ id }) => id) } },
    data: { showParticipants: true },
  });
}
