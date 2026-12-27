import type { PublicAchievement } from '@/features/achievements/types';
import type { MemberCertificate } from '@/features/certificates/types';

export type SettableStatus = 'ACTIVE' | 'INACTIVE' | 'ALUMNI';
export type MemberStatus = SettableStatus | 'APPLICANT';

export type LinkType =
  | 'GITHUB'
  | 'LINKEDIN'
  | 'PORTFOLIO'
  | 'RESEARCHGATE'
  | 'FACEBOOK'
  | 'X'
  | 'OTHER';

export interface MemberLink {
  type: LinkType;
  url: string;
}

/** true = shown on the public profile. */
export interface PrivacySettings {
  email: boolean;
  phone: boolean;
  batch: boolean;
  bio: boolean;
  links: boolean;
}

/** Backend `PublicPositionDto`. */
export interface PublicPosition {
  title: string;
  team: string | null;
  session: string;
  startDate: string;
  /** Null while it is held. */
  endDate: string | null;
  description: string | null;
  responsibilities: string | null;
}

export interface PublicParticipation {
  slug: string;
  title: string;
  startAt: string;
  roles: { code: string; name: string }[];
}

/** One step of the journey (MEM-07). Later kinds may arrive before this page knows them. */
export interface JourneyEntry {
  kind: string;
  date: string;
  endDate: string | null;
  title: string;
  details: string[];
  eventSlug: string | null;
}

interface MemberIdentity {
  slug: string;
  fullName: string;
  preferredName: string | null;
  photoUrl: string | null;
  department: string | null;
  batch: string | null;
}

/** Backend `PublicMemberCardDto`. */
export interface MemberCard extends MemberIdentity {
  /** In the directory those held now, elsewhere every one, latest first. */
  positions: PublicPosition[];
}

export interface AlumniCard extends MemberCard {
  joiningDate: string | null;
  alumniSince: string | null;
}

export interface AlumniList {
  items: AlumniCard[];
  nextCursor: string | null;
  total: number;
}

interface NamedFilter {
  slug: string;
  name: string;
}

export interface AlumniFilterOptions {
  sessions: string[];
  positions: NamedFilter[];
}

export interface MemberDirectory {
  items: MemberCard[];
  nextCursor: string | null;
  total: number;
}

export interface MemberFilterOptions {
  departments: string[];
  batches: string[];
  positions: NamedFilter[];
  teams: NamedFilter[];
}

/** Someone a picker offers. */
/** Who made something. Without a public profile only the name is left. */
export interface Byline {
  slug: string | null;
  fullName: string;
  photoUrl: string | null;
}

/** Somebody on a list of people in a form: a member, or anybody else by name. */
export interface Contributor {
  memberId: string | null;
  name: string;
  role?: string | null;
}

export interface MemberOption {
  id: string;
  fullName: string;
  department: string | null;
  batch: string | null;
  photoUrl: string | null;
}

interface MembershipFacts {
  joiningDate: string | null;
  alumniSince: string | null;
  ieeeMembershipStatus: string | null;
  ieeeCsMembershipStatus: string | null;
}

/** Backend `PublicMemberDto`: what is hidden arrives as null, never as a value. */
export interface PublicMember extends MemberCard, MembershipFacts {
  university: string | null;
  bio: string | null;
  email: string | null;
  phone: string | null;
  links: MemberLink[];
  membershipStatus: 'ACTIVE' | 'ALUMNI';
  /** Latest first. */
  participations: PublicParticipation[];
  /** Latest first. */
  achievements: PublicAchievement[];
  certificates: MemberCertificate[];
  /** Earliest first. */
  journey: JourneyEntry[];
}

/** Backend `SelfMemberDto`. */
export interface MyProfile extends MemberIdentity, MembershipFacts {
  university: string | null;
  bio: string | null;
  email: string | null;
  phone: string | null;
  studentId: string | null;
  ieeeId: string | null;
  links: MemberLink[];
  privacy: PrivacySettings;
  membershipStatus: MemberStatus;
  hasPublicProfile: boolean;
}

export interface AdminMemberRow extends MemberIdentity {
  id: string;
  email: string | null;
  membershipStatus: MemberStatus;
  hasAccount: boolean;
  createdAt: string;
  deletedAt: string | null;
}

export interface StatusChange {
  from: MemberStatus | null;
  to: MemberStatus;
  changedAt: string;
  changedBy: string | null;
  reason: string | null;
}

export interface AdminMember extends AdminMemberRow, MembershipFacts {
  phone: string | null;
  studentId: string | null;
  ieeeId: string | null;
  university: string | null;
  section: string | null;
  bio: string | null;
  links: MemberLink[];
  privacy: PrivacySettings;
  statusHistory: StatusChange[];
  updatedAt: string;
}

export interface AdminMemberList {
  items: AdminMemberRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MemberQuery {
  search: string;
  status: MemberStatus | '';
  department: string;
  batch: string;
  view: 'live' | 'removed';
  sort: 'name_asc' | 'name_desc' | 'newest' | 'oldest';
  page: number;
}
