import { Handshake } from 'lucide-react';
import { EmptyList } from '@/components/shared/empty-list';
import { PartnerLogo } from '@/features/partners/components/partner-logo';
import { TYPE_LABELS } from '@/features/partners/partner-text';
import type { PublicPartner, PublicPartners } from '@/features/partners/types';
import { SectionHeading } from './section-heading';

const MAX_PER_TYPE = 6;

/** The partners marked as featured; while none of a type is, simply its first ones. */
export function pickFeatured(partners: PublicPartner[]): PublicPartner[] {
  const featured = partners.filter(({ isFeatured }) => isFeatured);
  return (featured.length > 0 ? featured : partners).slice(0, MAX_PER_TYPE);
}

/** HOME-10: all logos in one even grid, type by type (design.md §13.8), with a short message while there are none. */
export function PartnersPreview({ groups }: { groups: PublicPartners[] }) {
  const rows = groups.flatMap(({ current }) => current);

  return (
    <section className="border-t border-border bg-surface-card">
      <div className="page-container flex flex-col gap-xl py-3xl lg:py-4xl">
        <SectionHeading
          title="Sponsors and collaborations"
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
          <ul className="-mx-sm grid grid-cols-2 gap-y-md sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
            {rows.flatMap(({ type, partners }) =>
              pickFeatured(partners).map((partner) => (
                <li key={partner.slug}>
                  <PartnerTile partner={partner} type={TYPE_LABELS[type]} />
                </li>
              )),
            )}
          </ul>
        )}
      </div>
    </section>
  );
}

function PartnerTile({
  partner,
  type,
}: {
  partner: PublicPartner;
  type: string;
}) {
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
      <span className="text-center type-small text-secondary">{type}</span>
    </>
  );
  return website ? (
    <a
      href={website}
      target="_blank"
      rel="noopener noreferrer"
      className="flex flex-col gap-sm rounded-sm p-sm transition-colors duration-fast hover:bg-page"
    >
      {logo}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  ) : (
    <div className="flex flex-col gap-sm p-sm">{logo}</div>
  );
}
