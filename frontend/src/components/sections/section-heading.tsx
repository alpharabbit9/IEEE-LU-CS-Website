import type { ReactNode } from 'react';
import { TextLink } from '@/components/ui/text-link';

/** Heading of a Home section, with the way to all of it. */
export function SectionHeading({
  title,
  lead,
  links = [],
}: {
  title: ReactNode;
  lead?: string;
  links?: { href: string; label: string }[];
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-xl gap-y-md">
      <div className="quiet flex flex-col gap-sm">
        <h2 className="type-display text-balance text-primary">{title}</h2>
        {lead && <p className="type-body-lg text-secondary">{lead}</p>}
      </div>
      {links.length > 0 && (
        <div className="flex flex-wrap gap-x-lg gap-y-sm">
          {links.map(({ href, label }) => (
            <TextLink key={href} href={href} className="type-body-lg">
              {label}
            </TextLink>
          ))}
        </div>
      )}
    </div>
  );
}
