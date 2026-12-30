import { Handshake } from 'lucide-react';
import Link from 'next/link';
import { EmptyList } from '@/components/shared/empty-list';
import { buttonClassName } from '@/components/ui/button';
import { PartnerLogo } from '@/features/partners/components/partner-logo';
import { TYPE_LABELS } from '@/features/partners/partner-text';
import type { PublicPartner, PublicPartners } from '@/features/partners/types';
import { cn } from '@/lib/utils';
import { LogoStrip } from './logo-strip';

const MAX_PER_TYPE = 6;
const LINKS = [
  { href: '/sponsors', label: 'All sponsors' },
  { href: '/collaborations', label: 'All collaborations' },
];

/** The partners marked as featured; while none of a type is, simply its first ones. */
export function pickFeatured(partners: PublicPartner[]): PublicPartner[] {
  const featured = partners.filter(({ isFeatured }) => isFeatured);
  return (featured.length > 0 ? featured : partners).slice(0, MAX_PER_TYPE);
}

/** HOME-10: the logos pass by in one strip (design.md §13.8), with a short message while there are none. */
export function PartnersPreview({ groups }: { groups: PublicPartners[] }) {
  const items = groups
    .flatMap(({ current }) => current)
    .flatMap(({ type, partners }) =>
      pickFeatured(partners).map((partner) => ({
        key: partner.slug,
        tile: <PartnerTile partner={partner} type={TYPE_LABELS[type]} />,
      })),
    );
  const title = (
    <h2 className="quiet w-fit type-display text-balance text-primary">
      Sponsors and collaborations
    </h2>
  );

  return (
    <section className="circuit border-t [--quiet:var(--surface-card)] border-border bg-surface-card py-3xl lg:py-4xl">
      {items.length === 0 ? (
        <div className="page-container flex flex-col gap-xl">
          {title}
          <EmptyList icon={Handshake}>
            No sponsors or partners to show yet.
          </EmptyList>
        </div>
      ) : (
        <LogoStrip
          title={title}
          links={LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={buttonClassName(
                'secondary',
                'min-h-12 px-sm sm:px-lg',
              )}
            >
              {label}
            </Link>
          ))}
          items={items}
        />
      )}
    </section>
  );
}

/** A light card in both themes: most logos are drawn for white paper. */
function PartnerTile({
  partner,
  type,
}: {
  partner: PublicPartner;
  type: string;
}) {
  const { name, logoUrl, website } = partner;
  const className =
    'flex h-full flex-col gap-md rounded-lg border border-border bg-surface-card p-md text-primary shadow-sm';
  const logo = (
    <>
      <PartnerLogo
        name={name}
        logoUrl={logoUrl}
        sizes="224px"
        className="h-16 w-full"
      />
      {!logoUrl && <span className="sr-only">{name}</span>}
      <span className="text-center type-small text-secondary">{type}</span>
    </>
  );
  return website ? (
    <a
      data-theme="light"
      href={website}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        className,
        'transition-[translate,box-shadow] duration-base ease-out hover:shadow-md motion-safe:hover:-translate-y-1',
      )}
    >
      {logo}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  ) : (
    <div data-theme="light" className={className}>
      {logo}
    </div>
  );
}
