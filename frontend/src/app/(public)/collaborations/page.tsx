import { pageMetadata } from '@/lib/seo/metadata';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { PartnerShowcase } from '@/features/partners/components/partner-showcase';
import { getPublicPartners } from '@/features/partners/public-partners';

const LEAD = 'The communities, universities and technical groups we work with.';

export const metadata = pageMetadata({
  path: '/collaborations',
  title: 'Collaborations',
  description: LEAD,
});

/** SPO-01, SPO-03, SPO-04. */
export default async function CollaborationsPage() {
  const data = await getPublicPartners('collaborations');
  return (
    <>
      <PageHero title="Collaborations" lead={LEAD} motif="bridge" />
      {data ? (
        <PartnerShowcase data={data} />
      ) : (
        <LoadProblem>
          This list could not be loaded. Please try again in a moment.
        </LoadProblem>
      )}
    </>
  );
}
