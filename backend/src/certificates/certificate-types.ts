/** schema.md §16. */
export const CERTIFICATE_TYPES = [
  'PARTICIPATION',
  'VOLUNTEER',
  'ORGANIZER',
  'SPEAKER',
  'ACHIEVEMENT',
  'APPRECIATION',
] as const;

export type CertificateType = (typeof CERTIFICATE_TYPES)[number];

/**
 * What a role at an event earns. Mentors and judges have no type of their own in the documents, so
 * they are thanked (ADR 0030 §3, NC-14).
 */
const BY_ROLE: Record<string, CertificateType> = {
  PARTICIPANT: 'PARTICIPATION',
  VOLUNTEER: 'VOLUNTEER',
  ORGANIZER: 'ORGANIZER',
  SPEAKER: 'SPEAKER',
};

export const typeOfRole = (roleCode: string): CertificateType =>
  BY_ROLE[roleCode] ?? 'APPRECIATION';

export const DEFAULT_TITLES: Record<CertificateType, string> = {
  PARTICIPATION: 'Certificate of Participation',
  VOLUNTEER: 'Certificate of Volunteering',
  ORGANIZER: 'Certificate of Organization',
  SPEAKER: 'Certificate for Speaking',
  ACHIEVEMENT: 'Certificate of Achievement',
  APPRECIATION: 'Certificate of Appreciation',
};

/** The line under the name, before the event or the achievement. */
export const REASONS: Record<CertificateType, string> = {
  PARTICIPATION: 'for taking part in',
  VOLUNTEER: 'for volunteering at',
  ORGANIZER: 'for organizing',
  SPEAKER: 'for speaking at',
  ACHIEVEMENT: 'for the achievement',
  APPRECIATION: 'with thanks for the contribution to',
};
