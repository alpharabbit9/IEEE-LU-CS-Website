import { Handshake } from 'lucide-react';
import { EmptyList } from '@/components/shared/empty-list';
import { Reveal } from '@/components/shared/reveal';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { PartnerLogo } from '@/features/partners/components/partner-logo';
import { TYPE_LABELS } from '@/features/partners/partner-text';
import type { PublicPartner, PublicPartners } from '@/features/partners/types';
import { cn } from '@/lib/utils';
import { SectionHeading } from './section-heading';

const MAX_PER_TYPE = 6;

/** The partners marked as featured; while none of a type is, simply its first ones. */
export function pickFeatured(partners: PublicPartner[]): PublicPartner[] {
  const featured = partners.filter(({ isFeatured }) => isFeatured);
  return (featured.length > 0 ? featured : partners).slice(0, MAX_PER_TYPE);
}

/** HOME-10: one logo row per type (design.md §13.8), with a short message while there are none. */
export function PartnersPreview({ groups }: { groups: PublicPartners[] }) {
  const rows = groups.flatMap(({ current }) => current);

  return (
    <section className="page-container flex flex-col gap-xl">
      <SectionHeading
        title="Sponsors &amp; collaborations"
        links={
          rows.length > 0
            ? [
                { href: '/sponsors', label: 'All sponsors' },
                { href: '/collaborations', label: 'All collaborations' },
              ]
            : []
        }
      />
      {rows.length === 0 ? (
        <EmptyList icon={Handshake}>
          No sponsors or partners to show yet.
        </EmptyList>
      ) : (
        <div className="flex flex-col divide-y divide-border border-y border-border">
          {rows.map(({ type, partners }) => (
            <div
              key={type}
              className="grid gap-md py-lg lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)] lg:items-center"
            >
              <h3 className="type-h4 text-secondary">{TYPE_LABELS[type]}</h3>
              <ul className="grid grid-cols-2 gap-md sm:grid-cols-3">
                {pickFeatured(partners).map((partner, index) => (
                  <Reveal as="li" key={partner.slug} index={index % 3}>
                    <PartnerTile partner={partner} />
                  </Reveal>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PartnerTile({ partner }: { partner: PublicPartner }) {
  const { name, logoUrl, website } = partner;
  const logo = (
    <>
      <PartnerLogo
        name={name}
        logoUrl={logoUrl}
        sizes="(min-width: 64rem) 240px, 45vw"
        className="h-16 w-full"
      />
      {!logoUrl && <span className="sr-only">{name}</span>}
    </>
  );
  const tile = cn(CARD, 'block p-md');
  return website ? (
    <a
      href={website}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(tile, CARD_LINK)}
    >
      {logo}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  ) : (
    <div className={tile}>{logo}</div>
  );
}
