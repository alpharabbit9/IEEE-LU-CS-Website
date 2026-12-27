export type PartnerGroup = 'sponsors' | 'collaborations';
export type PartnerType = 'INDUSTRY' | 'COMMUNITY' | 'ACADEMIC' | 'TECHNICAL';
export type PartnerStatus = 'current' | 'past' | 'removed';
export type PartnerSort = 'order' | 'name' | 'newest';

export interface PublicPartner {
  slug: string;
  name: string;
  type: PartnerType;
  logoUrl: string | null;
  website: string | null;
  description: string | null;
  /** `YYYY-MM-DD` */
  startDate: string | null;
  endDate: string | null;
  isFeatured: boolean;
}

/** `GET /partners?group=` */
export interface PublicPartners {
  group: PartnerGroup;
  current: { type: PartnerType; partners: PublicPartner[] }[];
  past: PublicPartner[];
}

export interface AdminPartner extends PublicPartner {
  id: string;
  isPast: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface AdminPartnerList {
  items: AdminPartner[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PartnerInput {
  name: string;
  type: PartnerType;
  website: string | null;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  isFeatured: boolean;
}

export interface PartnerFilters {
  search: string;
  type: PartnerType | '';
  status: PartnerStatus | '';
  sort: PartnerSort;
}
