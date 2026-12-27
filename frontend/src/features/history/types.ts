export type LinkKind =
  'EVENT' | 'SESSION' | 'PROJECT' | 'ACHIEVEMENT' | 'PUBLICATION';

/** Backend `HistoryLinkDto`. */
export interface HistoryLink {
  kind: LinkKind;
  title: string;
  /** Address of the record, or its id where a list page shows it. */
  key: string;
  member: string | null;
}

export interface HistoryEntry {
  id: string;
  title: string;
  description: string | null;
  entryDate: string;
  imageUrl: string | null;
  links: HistoryLink[];
}

export interface HistoryYear {
  year: number;
  /** Committees that began this year. */
  sessions: string[];
  entries: HistoryEntry[];
}

export interface AdminLink {
  kind: LinkKind;
  id: string;
  title: string;
  /** False: visitors do not see this link now. */
  isPublic: boolean;
}

export interface AdminEntry extends Omit<HistoryEntry, 'links'> {
  links: AdminLink[];
  deletedAt: string | null;
}

export interface AdminEntryList {
  items: AdminEntry[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LinkOption {
  id: string;
  title: string;
  year: number;
}
