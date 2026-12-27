import {
  excerptOf,
  readingTimeMinutes,
} from '../../src/common/rich-text/article.js';
import { slugify } from '../../src/common/text/slug.js';
import { DEMO_ASSETS, demoId, type Tx } from './demo-ids.js';
import { DEMO_MEMBER_IDS } from './demo-members.js';
import {
  daysBefore,
  type DemoStatus,
  reviewedAt,
  submitted,
} from './demo-submissions.js';
import { demoTags, removeDemoTags } from './demo-tags.js';

interface DemoPost {
  person: number;
  type: string;
  title: string;
  picture?: string;
  tags: string[];
  daysAgo: number;
  status?: DemoStatus;
  body: string;
}

const p = (...paragraphs: string[]) =>
  paragraphs.map((text) => `<p>${text}</p>`).join('');

const POSTS: DemoPost[] = [
  {
    person: 1,
    type: 'EXPERIENCE',
    title: 'Thirty-six hours, four people, one flood sensor',
    picture: 'hackathon',
    tags: ['Hackathon', 'IoT', 'Teamwork'],
    daysAgo: 6,
    body:
      p(
        'We arrived with an idea and a bag of cheap ultrasonic sensors. Six hours later none of them agreed on how deep a bucket of water was.',
        'That was the best thing that could have happened to us, because it forced the question we had avoided: how good does a warning have to be before people trust it?',
      ) +
      '<h3>What went wrong first</h3>' +
      p(
        'Every sensor drifted with the temperature of the room. Instead of buying better ones we took the middle value of five readings and threw the rest away.',
      ) +
      '<pre><code>def depth(sensor):\n    readings = sorted(sensor.read() for _ in range(5))\n    return readings[2]</code></pre>' +
      '<h3>What I would do again</h3>' +
      '<ul><li>Decide on day one what the demo shows, and build only that.</li><li>Sleep in shifts. Tired people delete working code.</li><li>Let someone who did not build it try it.</li></ul>' +
      '<blockquote><p>A warning that comes twice for nothing is not read the third time.</p></blockquote>' +
      p('We won, but the bucket is what I remember.'),
  },
  {
    person: 3,
    type: 'RESEARCH_SUMMARY',
    title: 'Reading Bangla handwriting on a phone without a connection',
    picture: 'machine-learning',
    tags: ['Machine Learning', 'Bangla', 'Research'],
    daysAgo: 14,
    body:
      p(
        'Most handwriting models assume a server. The offices that need them most often have neither a fast line nor a budget for one.',
        'Our paper asks how small such a model can become before it stops being useful for forms filled in by hand.',
      ) +
      '<h3>The idea in short</h3>' +
      p(
        'A large network teaches a small one. The small one never sees the correct answer alone; it also sees how unsure its teacher was, and that turns out to matter most for joined letters.',
      ) +
      '<h3>What we found</h3>' +
      '<ol><li>Compound characters cause most of the errors.</li><li>Cutting the model to a tenth of its size cost surprisingly little.</li><li>Photos taken at an angle hurt more than bad handwriting.</li></ol>' +
      p('The paper and the training code are linked from my profile.'),
  },
  {
    person: 2,
    type: 'TECHNICAL_ARTICLE',
    title: 'Your query is slow because of the rows you never see',
    picture: 'cloud-day',
    tags: ['Databases', 'PostgreSQL', 'Backend'],
    daysAgo: 23,
    body:
      p(
        'A page that shows twenty rows should not read two hundred thousand. When it does, the reason is usually hidden in one line of the query plan.',
      ) +
      '<h3>Ask the database first</h3>' +
      '<pre><code>EXPLAIN (ANALYZE, BUFFERS)\nSELECT id, title FROM events\nWHERE published_at IS NOT NULL\nORDER BY start_at DESC\nLIMIT 20;</code></pre>' +
      p(
        'Look for <strong>Rows Removed by Filter</strong>. Every one of those was read from disk, looked at and thrown away.',
      ) +
      '<h3>Give it a shorter way</h3>' +
      '<pre><code>CREATE INDEX events_published_start\n  ON events (start_at DESC)\n  WHERE published_at IS NOT NULL;</code></pre>' +
      p(
        'The index holds only published events and already has them in the right order, so the database reads twenty rows and stops.',
        'Measure again afterwards. An index nobody uses still has to be updated on every write.',
      ),
  },
  {
    person: 8,
    type: 'EVENT_REPORT',
    title: 'What ninety first-year students built in one afternoon',
    picture: 'web-workshop',
    tags: ['Workshop', 'Web'],
    daysAgo: 35,
    body:
      p(
        'We planned for forty people and ninety came. By three o’clock there were students sitting on the stairs with their laptops on their knees.',
        'Everyone left with a page of their own online. Some were a name on a coloured background, one was a working calculator for bus fares.',
      ) +
      '<h3>What helped</h3>' +
      '<ul><li>Mentors in coloured shirts, one for every eight students.</li><li>A printed sheet with the ten commands we used.</li><li>No slides after the first fifteen minutes.</li></ul>' +
      p('The next one is planned with a bigger room.'),
  },
  {
    person: 10,
    type: 'LEARNING_RESOURCE',
    title: 'How I prepare for a programming contest in six weeks',
    picture: 'competitive-programming',
    tags: ['Competitive Programming', 'C++'],
    daysAgo: 48,
    body:
      p(
        'Solving more problems is not a plan. This is the one that finally worked for me, an hour and a half a day.',
      ) +
      '<ol><li><strong>Weeks 1 and 2:</strong> one topic a day, three easy problems each.</li><li><strong>Weeks 3 and 4:</strong> problems slightly too hard, with a limit of forty minutes before reading the solution.</li><li><strong>Week 5:</strong> full contests with the team, one keyboard for three people.</li><li><strong>Week 6:</strong> only problems you failed before.</li></ol>' +
      p('Keep a notebook of mistakes. Mine says “long long” eleven times.'),
  },
  {
    person: 5,
    type: 'OPINION',
    title: 'Write the README before the code',
    tags: ['Open Source', 'Teamwork'],
    daysAgo: 63,
    body: p(
      'If you cannot explain in five sentences what a project does and how to start it, the code will not explain it either.',
      'Writing it first costs twenty minutes. It shows which decisions nobody has taken, and it gives the next person on the team a place to start that is not your phone number.',
      'Try it once on a small project and see how many functions you never have to write.',
    ),
  },
  {
    person: 6,
    type: 'TECHNICAL_ARTICLE',
    title: 'Three mistakes in my first login form',
    picture: 'cyber-security',
    tags: ['Security', 'Web'],
    daysAgo: 2,
    status: 'SUBMITTED',
    body: p(
      'It told visitors which addresses had an account, it compared passwords with a plain equals sign, and it let anyone try a million times.',
      'Here is how each of them was found and what I changed.',
    ),
  },
];

/** Behind the numbers of the achievements. */
const FIRST_SUBMISSION = 101;
const TAGS = [...new Set(POSTS.flatMap(({ tags }) => tags))];

export async function loadPosts(tx: Tx, today: Date): Promise<void> {
  const types = new Map(
    (await tx.postType.findMany()).map(({ code, id }) => [code, id]),
  );
  for (const [index, post] of POSTS.entries()) {
    const id = demoId('post', index + 1);
    const date = daysBefore(today, post.daysAgo);
    const status = post.status ?? 'APPROVED';
    await tx.post.create({
      data: {
        id,
        slug: slugify(post.title, 'post'),
        authorMemberId: demoId('member', post.person),
        typeId: types.get(post.type)!,
        title: post.title,
        excerpt: excerptOf(post.body),
        coverUrl: post.picture
          ? `${DEMO_ASSETS}/events/${post.picture}.webp`
          : null,
        body: post.body,
        readingTimeMinutes: readingTimeMinutes(post.body),
        status,
        submittedAt: date,
        ...reviewedAt(status, date),
        tags: {
          create: (await demoTags(tx, post.tags)).map((tagId) => ({ tagId })),
        },
      },
    });
    await submitted(tx, {
      number: FIRST_SUBMISSION + index,
      contentType: 'POST',
      contentId: id,
      person: post.person,
      status,
      date,
    });
  }
}

/** Also what a demo person wrote by hand; the review records go with `removeAchievements`. */
export async function removePosts(tx: Tx): Promise<void> {
  await tx.post.deleteMany({
    where: { authorMemberId: { in: DEMO_MEMBER_IDS } },
  });
  await removeDemoTags(tx, TAGS);
}
