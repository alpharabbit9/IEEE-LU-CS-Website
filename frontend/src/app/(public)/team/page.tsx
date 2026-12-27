import { pageMetadata } from '@/lib/seo/metadata';
import { LoadProblem } from '@/components/shared/load-problem';
import { CommitteePage } from '@/features/organization/components/public/committee-page';
import { getCommittee } from '@/features/organization/public-committee';

export const metadata = pageMetadata({
  path: '/team',
  title: 'Our team',
  description:
    'The executive committee of the chapter, and the committees before it.',
});

/** MEM-04. */
export default async function TeamPage() {
  const committee = await getCommittee();
  if (typeof committee === 'string') return <TeamProblem />;
  return <CommitteePage committee={committee} />;
}

function TeamProblem() {
  return (
    <LoadProblem>
      The committee could not be loaded. Please try again in a moment.
    </LoadProblem>
  );
}
