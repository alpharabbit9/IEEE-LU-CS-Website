import type { PartnerType } from '@/features/partners/types';

export type EventStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED';

export interface CategoryRef {
  slug: string;
  name: string;
}

export interface EventCard {
  slug: string;
  title: string;
  summary: string | null;
  category: CategoryRef;
  bannerUrl: string | null;
  startAt: string;
  endAt: string;
  venue: string | null;
  isOnline: boolean;
  /** Derived by the API from the dates (EVT-05). */
  status: EventStatus;
}

export interface EventList {
  items: EventCard[];
  nextCursor: string | null;
  total: number;
}

export interface EventFilters {
  years: number[];
  categories: (CategoryRef & { eventCount: number })[];
}

export interface PublicSpeaker {
  name: string;
  designation: string | null;
  photoUrl: string | null;
  profileUrl: string | null;
  memberSlug: string | null;
}

export interface EventPartner {
  slug: string;
  name: string;
  type: PartnerType;
  logoUrl: string | null;
  website: string | null;
}

export type RegistrationStatus = 'COMING_SOON' | 'OPEN' | 'CLOSED' | 'FULL';
export type RegistrationFieldKey =
  'name' | 'email' | 'studentId' | 'department' | 'batch' | 'phone';

export interface RegistrationField {
  key: RegistrationFieldKey;
  isRequired: boolean;
}

/** What a visitor needs to register. The status is derived by the API on every request (EVT-11). */
export interface PublicRegistration {
  status: RegistrationStatus;
  openAt: string | null;
  closeAt: string;
  /** Null: no limit. */
  capacity: number | null;
  placesLeft: number | null;
  /** Only those asked for, in form order. */
  fields: RegistrationField[];
}

export interface AdminRegistration {
  isEnabled: boolean;
  openAt: string | null;
  closeAt: string | null;
  capacity: number | null;
  fields: (RegistrationField & { isEnabled: boolean })[];
  /** Null while registration is off. */
  status: RegistrationStatus | null;
  registeredCount: number;
}

export interface RegistrationRow {
  id: string;
  /** Set when a signed-in member registered. */
  memberId: string | null;
  name: string;
  email: string;
  studentId: string | null;
  department: string | null;
  batch: string | null;
  phone: string | null;
  registeredAt: string;
  /** Roles already confirmed for this person at the event. */
  confirmedRoles: string[];
}

export interface RegistrationList {
  items: RegistrationRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RegistrationQuery {
  search: string;
  who: '' | 'member' | 'guest';
  sort: 'newest' | 'oldest' | 'name';
  page: number;
}

/** `GET /events/:slug` */
export interface PublicEvent extends EventCard {
  description: string | null;
  onlineUrl: string | null;
  speakers: PublicSpeaker[];
  partners: EventPartner[];
  reportContent: string | null;
  albumSlug: string | null;
  reportFileUrl: string | null;
  /** Null when the event does not take registrations. */
  registration: PublicRegistration | null;
  participantCount: number;
  /** Members with a public profile; null when the event does not name them (EVT-12). */
  participants: PublicParticipant[] | null;
}

export type EventView = 'live' | 'draft' | 'published' | 'archived';

export interface EventQuery {
  search: string;
  status: EventStatus | '';
  categoryId: string;
  year: string;
  view: EventView;
  sort: 'start_desc' | 'start_asc' | 'title' | 'newest';
  page: number;
}

export interface AdminEventRow extends EventCard {
  id: string;
  /** Null for a draft. */
  publishedAt: string | null;
  deletedAt: string | null;
}

export interface AdminEventList {
  items: AdminEventRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminSpeaker {
  id: string;
  memberId: string | null;
  name: string;
  designation: string | null;
  photoUrl: string | null;
  profileUrl: string | null;
}

export interface AdminEvent extends AdminEventRow {
  categoryId: string;
  description: string | null;
  onlineUrl: string | null;
  reportContent: string | null;
  reportFileUrl: string | null;
  partnerIds: string[];
  speakers: AdminSpeaker[];
  registration: AdminRegistration;
  showParticipants: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCategory extends CategoryRef {
  id: string;
  description: string | null;
  isActive: boolean;
  eventCount: number;
}

export interface ParticipationRole {
  code: string;
  name: string;
}

/** One person in one role (EVT-19). */
export interface ParticipationRow {
  id: string;
  /** Null for someone external. */
  memberId: string | null;
  name: string;
  /** Of an external person. */
  email: string | null;
  role: ParticipationRole;
  confirmedAt: string;
}

export interface ParticipationList {
  items: ParticipationRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ParticipationQuery {
  search: string;
  role: string;
  page: number;
}

export interface ParticipationResult {
  added: number;
  /** Already had this role at the event. */
  skipped: number;
}

export interface PublicParticipant {
  slug: string;
  fullName: string;
  photoUrl: string | null;
  roles: ParticipationRole[];
}

export interface EventOptions {
  partners: { id: string; name: string }[];
  participationRoles: ParticipationRole[];
}

/** What the signed-in admin may do; the API checks each request again. */
export interface EventRights {
  canCreate: boolean;
  canUpdate: boolean;
  canPublish: boolean;
  canArchive: boolean;
  canManageCategories: boolean;
  canReadRegistrations: boolean;
  canManageParticipants: boolean;
}
