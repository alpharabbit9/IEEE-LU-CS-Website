import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoadProblem } from '@/components/shared/load-problem';
import { CommitteePage } from '@/features/organization/components/public/committee-page';
import { pageMetadata } from '@/lib/seo/metadata';
import { getCommittee } from '@/features/organization/public-committee';

type Props = PageProps<'/team/[session]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const committee = await getCommittee((await params).session);
  if (typeof committee === 'string' || !committee.session) {
    return { title: 'Committee' };
  }
  const { session } = committee;
  return pageMetadata({
    path: `/team/${session}`,
    title: `Committee ${session}`,
    description: `The executive committee of the chapter in ${session}.`,
  });
}

/** MEM-04: a committee keeps its address after its session is over (IA-03). */
export default async function SessionTeamPage({ params }: Props) {
  const committee = await getCommittee((await params).session);
  if (committee === 'missing') notFound();
  if (committee === 'unavailable') {
    return (
      <LoadProblem>
        The committee could not be loaded. Please try again in a moment.
      </LoadProblem>
    );
  }
  return <CommitteePage committee={committee} />;
}
