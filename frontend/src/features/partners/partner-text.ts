import type { PartnerGroup, PartnerType } from './types';

export const TYPE_LABELS: Record<PartnerType, string> = {
  INDUSTRY: 'Industry',
  COMMUNITY: 'Community',
  ACADEMIC: 'Academic',
  TECHNICAL: 'Technical',
};

/** The two views of one feature (NC-19, ADR 0013 §1). */
export const GROUPS: Record<
  PartnerGroup,
  {
    title: string;
    /** Singular and plural for buttons, counts and messages. */
    one: string;
    many: string;
    section: string;
    types: readonly PartnerType[];
  }
> = {
  sponsors: {
    title: 'Sponsors',
    one: 'sponsor',
    many: 'sponsors',
    section: 'SPONSORS',
    types: ['INDUSTRY'],
  },
  collaborations: {
    title: 'Collaborations',
    one: 'partner',
    many: 'partners',
    section: 'COLLABORATIONS',
    types: ['COMMUNITY', 'ACADEMIC', 'TECHNICAL'],
  },
};

const MONTH = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const month = (date: string) => MONTH.format(new Date(`${date}T00:00:00Z`));

/** "Jan 2024 – Mar 2025", "Since Jan 2024", "Until Mar 2025", or null when no date is known. */
export function periodText(
  startDate: string | null,
  endDate: string | null,
): string | null {
  if (startDate && endDate) return `${month(startDate)} – ${month(endDate)}`;
  if (startDate) return `Since ${month(startDate)}`;
  if (endDate) return `Until ${month(endDate)}`;
  return null;
}

/** "https://www.acme.example/about" → "acme.example" */
export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
