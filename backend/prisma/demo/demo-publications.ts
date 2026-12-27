import { slugify } from '../../src/common/text/slug.js';
import { DEMO_ACTOR, demoId, type Tx } from './demo-ids.js';
import { DEMO_MEMBER_IDS } from './demo-members.js';
import {
  daysBefore,
  type DemoStatus,
  reviewedAt,
  submitted,
} from './demo-submissions.js';

interface DemoPublication {
  title: string;
  type: string;
  venue: string;
  abstract: string;
  /** In order: a number is a demo member, a text somebody from outside. */
  authors: (number | string)[];
  doi?: string;
  daysAgo: number;
  status?: DemoStatus;
}

/** 10.5555 is the DOI prefix set aside for examples, so none of these leads to a real paper. */
const PUBLICATIONS: DemoPublication[] = [
  {
    title: 'Reading Bangla handwriting with small neural networks',
    type: 'CONFERENCE',
    venue: 'Proc. Example Conference on Computing',
    abstract:
      'Handwriting models usually assume a server. We ask how small such a model can become before it stops being useful for forms filled in by hand, and find that a tenth of the size costs surprisingly little when the small model also learns how unsure its teacher was.',
    authors: [3, 4, 'Example Supervisor'],
    doi: '10.5555/demo.2026.001',
    daysAgo: 130,
  },
  {
    title: 'When should a river warn? Agreement between neighbouring sensors',
    type: 'JOURNAL',
    venue: 'Example Journal of Embedded Systems',
    abstract:
      'Cheap water sensors drift. Instead of better hardware we use agreement: a warning is sent only when two neighbouring posts see the same rise. Over one monsoon this removed nine of ten false alarms and delayed a true one by eleven minutes at most.',
    authors: [1, 2, 5, 'Example Hydrologist'],
    doi: '10.5555/demo.2026.002',
    daysAgo: 220,
  },
  {
    title: 'How students choose passwords after a security workshop',
    type: 'POSTER',
    venue: 'Example Symposium on Usable Security',
    abstract:
      'We asked three hundred students about their habits before and three months after a workshop. Many had moved to a password manager. Few had changed the password they use most.',
    authors: [6, 8],
    daysAgo: 300,
  },
  {
    title: 'Estimating bus arrival from the phones of riders',
    type: 'PREPRINT',
    venue: 'Example Preprint Archive',
    abstract:
      'A campus bus has no transmitter, but its riders do. We show that three phones on board are enough to predict the arrival at the next stop within a minute, without keeping any trace of who shared a position.',
    authors: [10, 6, 8],
    doi: '10.5555/demo.2025.004',
    daysAgo: 410,
  },
  {
    title: 'A lightweight model for recognising joined Bangla letters',
    type: 'THESIS',
    venue: 'Leading University',
    abstract:
      'Joined letters cause most of the errors in handwriting recognition for Bangla. This thesis describes a data set collected on campus and a model that treats a joined letter as a sequence of its parts.',
    authors: [3],
    daysAgo: 560,
  },
  {
    title: 'Peer tutoring at a small university: what the first year taught us',
    type: 'JOURNAL',
    venue: 'Example Journal of Computing Education',
    abstract:
      'A student-run help desk paired four hundred requests with other students. We describe what kept tutors coming back and why matching by free hours mattered more than matching by skill.',
    authors: [2, 9],
    daysAgo: 40,
    status: 'UNDER_REVIEW',
  },
];

const FIRST_SUBMISSION = 301;

export async function loadPublications(tx: Tx, today: Date): Promise<void> {
  const types = new Map(
    (await tx.publicationType.findMany()).map(({ code, id }) => [code, id]),
  );
  for (const [index, one] of PUBLICATIONS.entries()) {
    const id = demoId('publication', index + 1);
    const date = daysBefore(today, one.daysAgo);
    const status = one.status ?? 'APPROVED';
    await tx.publication.create({
      data: {
        id,
        slug: `demo-${slugify(one.title, 'publication')}`,
        title: one.title,
        abstract: one.abstract,
        publicationTypeId: types.get(one.type)!,
        venue: one.venue,
        publicationDate: date,
        doi: one.doi,
        status,
        createdBy: DEMO_ACTOR,
        ...reviewedAt(status, date),
        authors: {
          create: one.authors.map((author, order) => ({
            authorOrder: order + 1,
            ...(typeof author === 'number'
              ? { memberId: demoId('member', author) }
              : { externalName: author }),
          })),
        },
      },
    });
    await submitted(tx, {
      number: FIRST_SUBMISSION + index,
      contentType: 'PUBLICATION',
      contentId: id,
      person: one.authors[0] as number,
      status,
      date,
    });
  }
}

export async function removePublications(tx: Tx): Promise<void> {
  await tx.publication.deleteMany({ where: { createdBy: DEMO_ACTOR } });
  await tx.publicationAuthor.deleteMany({
    where: { memberId: { in: DEMO_MEMBER_IDS } },
  });
}
