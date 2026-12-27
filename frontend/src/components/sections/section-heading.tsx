import type { ReactNode } from 'react';
import { ArrowLink } from '@/components/ui/text-link';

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
    <div className="flex flex-wrap items-end justify-between gap-x-xl gap-y-md">
      <div className="flex flex-col gap-xs">
        <h2 className="type-h1 text-primary">{title}</h2>
        {lead && <p className="type-body-lg text-secondary">{lead}</p>}
      </div>
      {links.length > 0 && (
        <div className="flex flex-wrap gap-x-lg gap-y-sm">
          {links.map(({ href, label }) => (
            <ArrowLink key={href} href={href}>
              {label}
            </ArrowLink>
          ))}
        </div>
      )}
    </div>
  );
}
