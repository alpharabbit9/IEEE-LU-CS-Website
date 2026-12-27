import { PartnerType } from '../../generated/prisma/enums.js';

export { chapterToday, fromDateText, toDateText } from '../../common/dates.js';

/**
 * How the four partner types map to the two public pages and the two admin sections (NC-19,
 * ADR 0013 §1). The domain is a `content_domains.code`, checked against `admin_scopes`.
 */
export const PARTNER_GROUPS = {
  sponsors: { domain: 'SPONSORS', types: [PartnerType.INDUSTRY] },
  collaborations: {
    domain: 'COLLABORATIONS',
    types: [PartnerType.COMMUNITY, PartnerType.ACADEMIC, PartnerType.TECHNICAL],
  },
} as const satisfies Record<
  string,
  { domain: string; types: readonly PartnerType[] }
>;

export type PartnerGroup = keyof typeof PARTNER_GROUPS;

export const PARTNER_GROUP_NAMES = Object.keys(
  PARTNER_GROUPS,
) as PartnerGroup[];

export const PARTNER_TYPES = Object.values(PartnerType);

export function domainOf(type: PartnerType): string {
  return type === PartnerType.INDUSTRY
    ? PARTNER_GROUPS.sponsors.domain
    : PARTNER_GROUPS.collaborations.domain;
}

/** A partnership is past from its end date on (SPO-04). */
export function isPast(endDate: Date | null, today: Date): boolean {
  return endDate !== null && endDate <= today;
}
