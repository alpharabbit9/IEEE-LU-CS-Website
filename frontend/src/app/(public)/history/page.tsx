import { pageMetadata } from '@/lib/seo/metadata';
import { History } from 'lucide-react';
import { EmptyList } from '@/components/shared/empty-list';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Timeline } from '@/features/history/components/public/timeline';
import { getHistory } from '@/features/history/public-history';

const LEAD =
  'How the chapter got here: the people, the firsts and the days worth remembering.';

export const metadata = pageMetadata({
  path: '/history',
  title: 'History',
  description: LEAD,
});

/** HIS-01 to HIS-03, HIS-05. */
export default async function HistoryPage() {
  const history = await getHistory();
  const hero = <PageHero title="Our history" lead={LEAD} motif="timeline" />;
  if (!history) {
    return (
      <>
        {hero}
        <LoadProblem>
          The timeline could not be loaded. Please try again in a moment.
        </LoadProblem>
      </>
    );
  }
  return (
    <>
      {hero}
      <div className="page-container py-3xl lg:py-4xl">
        {history.years.length === 0 ? (
          <EmptyList icon={History}>
            The first chapter is still being written.
          </EmptyList>
        ) : (
          <Timeline years={history.years} />
        )}
      </div>
    </>
  );
}
