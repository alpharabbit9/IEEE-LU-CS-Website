import { pageMetadata } from '@/lib/seo/metadata';
import { AchievementsStrip } from '@/components/sections/achievements-strip';
import { AboutPreview } from '@/components/sections/about-preview';
import { CategoryMarquee } from '@/components/sections/category-marquee';
import { ClosingCta } from '@/components/sections/closing-cta';
import { HomeHero } from '@/components/sections/home-hero';
import { PartnersPreview } from '@/components/sections/partners-preview';
import { Pillars } from '@/components/sections/pillars';
import { ProjectShowcase } from '@/components/sections/project-showcase';
import { TeamPreview } from '@/components/sections/team-preview';
import { RecentPosts } from '@/components/sections/recent-posts';
import { RecentEvents } from '@/components/sections/recent-events';
import { getAboutContent } from '@/features/about/public-about';
import { getAchievements } from '@/features/achievements/public-achievements';
import { getEventFilters, getEvents } from '@/features/events/public-events';
import { getCommittee } from '@/features/organization/public-committee';
import { getPosts } from '@/features/posts/public-posts';
import { getProjects } from '@/features/projects/public-projects';
import { getPublicPartners } from '@/features/partners/public-partners';
import { getHiddenSections } from '@/features/settings/home-sections';
import { getPublicSettings } from '@/features/settings/public-site';
import type { HomeSectionKey } from '@/features/settings/types';
import { ImpactStats } from '@/features/statistics/components/impact-stats';
import { getStatistics } from '@/features/statistics/public-statistics';
import { JsonLd } from '@/lib/seo/json-ld';
import { organizationJsonLd } from '@/lib/seo/schema';
import { CHAPTER_NAME } from '@/lib/site';

export const metadata = pageMetadata({
  path: '/',
  title: null,
  description: `The ${CHAPTER_NAME}: workshops, hackathons, research and people to share them with.`,
});

/**
 * Home, in the order of design.md §13. A section is left out when it is switched off (ADM-07), when
 * it has nothing to show (HOME-14) or when the API cannot be reached; the hero and the way to join
 * are always there.
 */
export default async function HomePage() {
  const [settings, hidden] = await Promise.all([
    getPublicSettings(),
    getHiddenSections(),
  ]);
  /** Nothing is loaded for a section nobody will see. */
  const load = <T,>(keys: HomeSectionKey[], read: () => Promise<T>) =>
    keys.every((key) => hidden.includes(key)) ? null : read();
  const [
    about,
    sponsors,
    collaborations,
    filters,
    ongoing,
    upcoming,
    completed,
    committee,
    achievements,
    posts,
    projects,
    statistics,
  ] = await Promise.all([
    load(['ABOUT', 'PILLARS'], getAboutContent),
    load(['PARTNERS'], () => getPublicPartners('sponsors')),
    load(['PARTNERS'], () => getPublicPartners('collaborations')),
    load(['CATEGORIES'], getEventFilters),
    load(['EVENTS'], () => getEvents({ status: 'ONGOING' }, 3)),
    load(['EVENTS'], () => getEvents({ status: 'UPCOMING' }, 3)),
    load(['EVENTS'], () => getEvents({ status: 'COMPLETED' }, 3)),
    load(['TEAM'], () => getCommittee()),
    load(['ACHIEVEMENTS'], () => getAchievements({}, 4)),
    load(['POSTS'], () => getPosts({}, 3)),
    load(['PROJECTS'], () => getProjects({}, 3)),
    load(['STATISTICS'], getStatistics),
  ]);
  const partners = [sponsors, collaborations].filter((group) => group !== null);
  const isOn = (key: HomeSectionKey) => !hidden.includes(key);

  return (
    <>
      <JsonLd data={organizationJsonLd(settings)} />
      <HomeHero chapterName={settings['chapter.name'] ?? CHAPTER_NAME} />
      {filters && <CategoryMarquee categories={filters.categories} />}
      {statistics && <ImpactStats items={statistics} />}
      <div className="flex flex-col gap-3xl py-3xl lg:gap-4xl lg:py-4xl">
        {about && isOn('ABOUT') && <AboutPreview content={about} />}
        {about && isOn('PILLARS') && <Pillars activities={about.activities} />}
        <RecentEvents
          groups={[
            { status: 'ONGOING', events: ongoing?.items ?? [] },
            { status: 'UPCOMING', events: upcoming?.items ?? [] },
            { status: 'COMPLETED', events: completed?.items ?? [] },
          ]}
        />
        {projects && <ProjectShowcase projects={projects.items} />}
        {achievements && <AchievementsStrip items={achievements.items} />}
        {posts && <RecentPosts posts={posts.items} />}
        {committee !== null && typeof committee === 'object' && (
          <TeamPreview committee={committee} />
        )}
        {partners.length > 0 && <PartnersPreview groups={partners} />}
        <ClosingCta />
      </div>
    </>
  );
}
