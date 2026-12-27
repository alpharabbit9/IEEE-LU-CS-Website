import { pageMetadata } from '@/lib/seo/metadata';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { PartnerShowcase } from '@/features/partners/components/partner-showcase';
import { getPublicPartners } from '@/features/partners/public-partners';

const LEAD = 'The companies and organisations that support the chapter’s work.';

export const metadata = pageMetadata({
  path: '/sponsors',
  title: 'Sponsors',
  description: LEAD,
});

/** SPO-01, SPO-03, SPO-04. */
export default async function SponsorsPage() {
  const data = await getPublicPartners('sponsors');
  return (
    <>
      <PageHero title="Sponsors" lead={LEAD} motif="bridge" />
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
