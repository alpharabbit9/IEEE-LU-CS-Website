import type { Tx } from './demo-ids.js';

const KEY = 'about.content';
/** Marks the row as ours. Saving the About page in the dashboard replaces it, and the text stays. */
const MARK = 'Example text for the About page (demo data).';

const ABOUT = {
  intro:
    '<p>We are students of Leading University who learn computing by doing it together: in workshops, contests, research groups and long evenings before a deadline.</p>',
  affiliation:
    '<p>The chapter belongs to the IEEE Computer Society, the largest community of computing professionals in the world.</p>',
  university:
    '<p>Leading University in Sylhet is our home. Its labs, teachers and students make everything here possible.</p>',
  mission:
    '<p>Give every student a place to practise, to ask and to build something they are proud of.</p>',
  vision:
    '<p>A campus where good ideas become working software, and where nobody has to learn alone.</p>',
  objectives:
    '<ul><li>Teach practical skills every month</li><li>Support student research and publications</li><li>Connect members with industry and alumni</li><li>Welcome beginners from every department</li></ul>',
  activities: {
    'technical-workshops': 'Hands-on sessions, from first steps to deployment.',
    seminars: 'Talks by researchers, engineers and alumni.',
    competitions: 'Programming contests and capture-the-flag nights.',
    hackathons: 'One night, one team and one real problem.',
    research: 'Reading groups and help with a first paper.',
    publications: 'Support from the first draft to submission.',
    'community-activities': 'Work with schools and local communities.',
    networking: 'Evenings with people who do the job already.',
    'professional-development': 'CV reviews, mock interviews and mentoring.',
  },
};

/** Only when nobody has written an About page yet. */
export async function loadAbout(tx: Tx): Promise<void> {
  if (await tx.siteSetting.findUnique({ where: { key: KEY } })) return;
  await tx.siteSetting.create({
    data: { key: KEY, value: ABOUT, description: MARK },
  });
}

export async function removeAbout(tx: Tx): Promise<void> {
  await tx.siteSetting.deleteMany({
    where: { key: KEY, description: MARK, updatedBy: null },
  });
}
