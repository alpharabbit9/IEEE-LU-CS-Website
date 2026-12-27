import { pageMetadata } from '@/lib/seo/metadata';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { AboutSections } from '@/features/about/components/about-sections';
import { getAboutContent } from '@/features/about/public-about';
import { ImpactStats } from '@/features/statistics/components/impact-stats';
import { getStatistics } from '@/features/statistics/public-statistics';
import { CHAPTER_NAME } from '@/lib/site';

export const metadata = pageMetadata({
  path: '/about',
  title: 'About',
  description: `Who we are, what we stand for and what we do: the ${CHAPTER_NAME}.`,
});

/** ABT-01, ABT-02, ABT-03, ABT-04. Content comes from the dashboard editor (ABT-05). */
export default async function AboutPage() {
  const [content, statistics] = await Promise.all([
    getAboutContent(),
    getStatistics(),
  ]);
  return (
    <>
      <PageHero
        title="About the chapter"
        lead={`The ${CHAPTER_NAME}: who we are, what we stand for and what we do.`}
        motif="mesh"
      />
      {statistics && <ImpactStats items={statistics} />}
      {content ? (
        <AboutSections content={content} />
      ) : (
        <LoadProblem>
          This page’s content could not be loaded. Please try again in a moment.
        </LoadProblem>
      )}
    </>
  );
}
