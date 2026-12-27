export interface Session {
  id: string;
  /** "2026-2027"; also its address. */
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  positionCount: number;
  /** Positions that have not ended. */
  openCount: number;
}

export interface ListItem {
  id: string;
  name: string;
  isActive: boolean;
  positionCount: number;
  /** Teams only. */
  description?: string | null;
  /** Position titles only: the row on the committee page. */
  level?: number;
}

/** Backend `OrganizationDto`. */
export interface Organization {
  sessions: Session[];
  teams: ListItem[];
  titles: ListItem[];
}

interface Ref {
  id: string;
  name: string;
}

export interface AdminPosition {
  id: string;
  member: Ref;
  title: Ref;
  team: Ref | null;
  session: Ref;
  startDate: string;
  /** Null while it is held. */
  endDate: string | null;
  description: string | null;
  responsibilities: string | null;
}

export interface PositionList {
  items: AdminPosition[];
  total: number;
  page: number;
  pageSize: number;
}

/** Backend `CommitteeMemberDto`. */
export interface CommitteeMember {
  name: string;
  /** Null when the member has no public profile any more. */
  slug: string | null;
  photoUrl: string | null;
  title: string;
  /** Row on the page, 1 first. */
  level: number;
  team: string | null;
}

export interface Committee {
  session: string | null;
  isCurrent: boolean;
  members: CommitteeMember[];
  /** With a committee to show, latest first. */
  sessions: string[];
}
