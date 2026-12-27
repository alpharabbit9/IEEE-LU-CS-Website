import { z } from 'zod';
import type { AdminMember, LinkType } from './types';

const LINK_TYPES = [
  'GITHUB',
  'LINKEDIN',
  'PORTFOLIO',
  'RESEARCHGATE',
  'FACEBOOK',
  'X',
  'OTHER',
] as const satisfies readonly LinkType[];

export const MAX_LINKS = 8;

const optional = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters.`);

/** The API's rules (ADR 0019), for early help; the API stays the authority. */
export const linksSchema = z.array(
  z.object({
    type: z.enum(LINK_TYPES),
    url: z
      .string()
      .trim()
      .max(300, 'Use at most 300 characters.')
      .refine(isWebAddress, 'Enter a full address, like https://example.org.'),
  }),
);

export const memberSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Enter the full name.')
    .max(120, 'Use at most 120 characters.'),
  preferredName: optional(60),
  email: z.union([
    z.literal(''),
    z.string().trim().pipe(z.email('Enter an email address.')),
  ]),
  phone: optional(30),
  studentId: optional(40),
  ieeeId: optional(40),
  university: optional(160),
  department: optional(120),
  batch: optional(60),
  section: optional(20),
  ieeeMembershipStatus: optional(60),
  ieeeCsMembershipStatus: optional(60),
  bio: optional(1000),
  joiningDate: z.string(),
  links: linksSchema,
});
export type MemberValues = z.infer<typeof memberSchema>;

export const statusSchema = z
  .object({
    status: z.enum(['ACTIVE', 'INACTIVE', 'ALUMNI']),
    alumniSince: z.string(),
    reason: optional(300),
  })
  .refine(({ status, alumniSince }) => status !== 'ALUMNI' || alumniSince, {
    path: ['alumniSince'],
    message: 'Enter the date they became an alumnus or alumna.',
  });
export type StatusValues = z.infer<typeof statusSchema>;

export const profileSchema = z.object({
  preferredName: optional(60),
  bio: optional(1000),
  links: linksSchema,
  privacy: z.object({
    email: z.boolean(),
    phone: z.boolean(),
    batch: z.boolean(),
    bio: z.boolean(),
    links: z.boolean(),
  }),
});
export type ProfileValues = z.infer<typeof profileSchema>;

function isWebAddress(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    return new URL(value).hostname.includes('.');
  } catch {
    return false;
  }
}

export function toMemberValues(member?: AdminMember): MemberValues {
  return {
    fullName: member?.fullName ?? '',
    preferredName: member?.preferredName ?? '',
    email: member?.email ?? '',
    phone: member?.phone ?? '',
    studentId: member?.studentId ?? '',
    ieeeId: member?.ieeeId ?? '',
    university: member?.university ?? '',
    department: member?.department ?? '',
    batch: member?.batch ?? '',
    section: member?.section ?? '',
    ieeeMembershipStatus: member?.ieeeMembershipStatus ?? '',
    ieeeCsMembershipStatus: member?.ieeeCsMembershipStatus ?? '',
    bio: member?.bio ?? '',
    joiningDate: member?.joiningDate ?? '',
    links: member?.links ?? [],
  };
}

/** Empty text means "none"; the API stores that as null. */
export function toMemberInput(values: MemberValues, hasAccount = false) {
  const { links, email, ...rest } = values;
  return {
    ...Object.fromEntries(
      Object.entries(rest).map(([field, value]) => [field, value || null]),
    ),
    // The sign-in email is read-only here (ADR 0019 §4).
    ...(!hasAccount && { email: email || null }),
    links,
  };
}
