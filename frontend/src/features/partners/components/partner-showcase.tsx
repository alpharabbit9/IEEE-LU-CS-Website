import { ArrowUpRight, Handshake } from 'lucide-react';
import { EmptyList } from '@/components/shared/empty-list';
import { Reveal } from '@/components/shared/reveal';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { GROUPS, periodText, siteName, TYPE_LABELS } from '../partner-text';
import type { PublicPartner, PublicPartners } from '../types';
import { PartnerLogo } from './partner-logo';

/** Everything below the hero of `/sponsors` and `/collaborations` (SPO-01, SPO-03, SPO-04). */
export function PartnerShowcase({ data }: { data: PublicPartners }) {
  const { group, current, past } = data;
  const { many } = GROUPS[group];

  if (current.length === 0 && past.length === 0) {
    return (
      <div className="page-container py-3xl lg:py-4xl">
        <EmptyList icon={Handshake}>No {many} to show yet.</EmptyList>
      </div>
    );
  }

  return (
    <div className="page-container flex flex-col gap-3xl py-3xl lg:gap-4xl lg:py-4xl">
      {current.map(({ type, partners }) => (
        <section key={type} className="flex flex-col gap-xl">
          <h2 className="type-h1 text-balance text-primary">
            {group === 'sponsors'
              ? 'Our sponsors'
              : `${TYPE_LABELS[type]} partners`}
          </h2>
          <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((partner, index) => (
              <Reveal
                as="li"
                key={partner.slug}
                index={index % 3}
                className="flex"
              >
                <PartnerCard partner={partner} />
              </Reveal>
            ))}
          </ul>
        </section>
      ))}

      {past.length > 0 && (
        <section className="flex flex-col gap-xl">
          <h2 className="type-h2 text-primary">Past {many}</h2>
          <ul className="grid gap-x-xl sm:grid-cols-2 lg:grid-cols-3">
            {past.map((partner) => (
              <PastPartner key={partner.slug} partner={partner} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const SURFACE = cn(
  CARD,
  'relative flex flex-1 flex-col gap-md overflow-hidden p-lg',
);

function PartnerCard({ partner }: { partner: PublicPartner }) {
  const { name, logoUrl, website, description, startDate, endDate } = partner;
  const period = periodText(startDate, endDate);
  const content = (
    <>
      <PartnerLogo
        name={name}
        logoUrl={logoUrl}
        sizes="(min-width: 64rem) 352px, (min-width: 40rem) 45vw, 90vw"
        className="h-28 w-full"
        wordmarkClassName="type-h2"
      />
      <span className="flex flex-1 flex-col gap-xs border-t border-border pt-md">
        <span className="flex items-start justify-between gap-sm">
          <span className="type-h4 text-primary">{name}</span>
          {website && (
            <ArrowUpRight
              aria-hidden
              strokeWidth={1.5}
              className="mt-px size-5 shrink-0 text-muted transition-[translate,color] duration-base ease-out group-hover:text-primary motion-safe:group-hover:translate-x-px motion-safe:group-hover:-translate-y-px"
            />
          )}
        </span>
        {description && (
          <span className="type-small text-pretty text-secondary">
            {description}
          </span>
        )}
        {(website || period) && (
          <span className="mt-auto flex flex-wrap justify-between gap-x-md pt-sm type-small text-muted">
            {website && <span>{siteName(website)}</span>}
            {period && <span>{period}</span>}
          </span>
        )}
      </span>
    </>
  );

  // Only a card that leads somewhere lifts on hover.
  return website ? (
    <a
      href={website}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('group', SURFACE, CARD_LINK)}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary-500 transition-[scale] duration-slow ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
      {content}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  ) : (
    <div className={SURFACE}>{content}</div>
  );
}

function PastPartner({ partner }: { partner: PublicPartner }) {
  const period = periodText(partner.startDate, partner.endDate);
  return (
    <li className="flex items-center gap-md border-t border-border py-md">
      {partner.logoUrl && (
        <PartnerLogo
          name={partner.name}
          logoUrl={partner.logoUrl}
          sizes="64px"
          className="h-12 w-16 shrink-0 grayscale"
        />
      )}
      <span className="flex min-w-0 flex-col">
        <span className="type-body font-medium text-primary">
          {partner.name}
        </span>
        {period && <span className="type-small text-secondary">{period}</span>}
      </span>
    </li>
  );
}
