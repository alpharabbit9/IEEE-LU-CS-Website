import { pageMetadata } from '@/lib/seo/metadata';
import { Images } from 'lucide-react';
import Link from 'next/link';
import { EmptyList } from '@/components/shared/empty-list';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { AlbumCard } from '@/features/gallery/components/public/album-card';
import {
  getAlbums,
  getAlbumYears,
  readGalleryQuery,
} from '@/features/gallery/public-gallery';
import { PeoplePages } from '@/features/members/components/public/people-pages';
import { chipClassName } from '@/components/ui/chip';
import { hrefWith } from '@/lib/list-query';

const LEAD = 'Workshops, contests and late evenings in the lab, year by year.';

export const metadata = pageMetadata({
  path: '/gallery',
  title: 'Gallery',
  description: LEAD,
});

/** GAL-01: year, then album. */
export default async function GalleryPage({
  searchParams,
}: PageProps<'/gallery'>) {
  const { year, cursor } = readGalleryQuery(await searchParams);
  const [list, years] = await Promise.all([
    getAlbums({ year, cursor }),
    getAlbumYears(),
  ]);
  const hero = <PageHero title="Gallery" lead={LEAD} motif="frames" />;
  if (!list || !years) {
    return (
      <>
        {hero}
        <LoadProblem>
          The albums could not be loaded. Please try again in a moment.
        </LoadProblem>
      </>
    );
  }
  const shownYears = [...new Set(list.items.map((album) => album.year))];
  return (
    <>
      {hero}
      <div className="page-container flex flex-col gap-2xl py-3xl lg:py-4xl">
        {years.length > 1 && (
          <nav aria-label="Years" className="flex flex-wrap gap-sm">
            <YearLink isCurrent={!year}>All years</YearLink>
            {years.map((one) => (
              <YearLink
                key={one}
                year={String(one)}
                isCurrent={year === String(one)}
              >
                {one}
              </YearLink>
            ))}
          </nav>
        )}
        {list.items.length === 0 && (
          <EmptyList icon={Images}>
            {year ? `No albums from ${year}.` : 'No photos to show yet.'}
          </EmptyList>
        )}
        {shownYears.map((one, group) => (
          <section
            key={one}
            aria-labelledby={`year-${one}`}
            className="grid gap-lg lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-2xl"
          >
            <h2
              id={`year-${one}`}
              className="type-h1 text-primary tabular-nums lg:sticky lg:top-24 lg:self-start"
            >
              {one}
              <span
                aria-hidden
                className="mt-xs block h-1 w-12 bg-primary-500"
              />
            </h2>
            <ul className="grid gap-x-xl gap-y-2xl sm:grid-cols-2 lg:grid-cols-3">
              {list.items
                .filter((album) => album.year === one)
                .map((album, index) => (
                  <Reveal
                    as="li"
                    key={album.slug}
                    index={index % 3}
                    className="flex min-w-0"
                  >
                    <AlbumCard
                      album={album}
                      priority={group === 0 && index === 0}
                    />
                  </Reveal>
                ))}
            </ul>
          </section>
        ))}
        <PeoplePages
          firstHref={cursor && hrefWith('/gallery', { year })}
          nextHref={
            list.nextCursor &&
            hrefWith('/gallery', { year, cursor: list.nextCursor })
          }
        />
      </div>
    </>
  );
}

function YearLink({
  year,
  isCurrent,
  children,
}: {
  year?: string;
  isCurrent: boolean;
  children: string | number;
}) {
  return (
    <Link
      href={hrefWith('/gallery', { year })}
      aria-current={isCurrent ? 'page' : undefined}
      className={chipClassName(isCurrent, 'tabular-nums')}
    >
      {children}
    </Link>
  );
}
