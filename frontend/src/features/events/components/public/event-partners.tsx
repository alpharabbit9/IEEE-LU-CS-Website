import { CARD, CARD_LINK } from '@/components/ui/card';
import { PartnerLogo } from '@/features/partners/components/partner-logo';
import { cn } from '@/lib/utils';
import type { EventPartner } from '../../types';

/** SPO-05: the organisations behind one event. */
export function EventPartners({ partners }: { partners: EventPartner[] }) {
  return (
    <ul className="grid grid-cols-2 gap-md sm:grid-cols-3">
      {partners.map(({ slug, name, logoUrl, website }) => {
        const logo = (
          <>
            <PartnerLogo
              name={name}
              logoUrl={logoUrl}
              sizes="(min-width: 64rem) 200px, 45vw"
              className="h-14 w-full"
              wordmarkClassName="type-h4"
            />
            {!logoUrl && <span className="sr-only">{name}</span>}
          </>
        );
        const tile = cn(CARD, 'block p-md');
        return (
          <li key={slug}>
            {website ? (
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
            )}
          </li>
        );
      })}
    </ul>
  );
}
