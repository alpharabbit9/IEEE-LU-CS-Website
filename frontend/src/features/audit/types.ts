/** `AuditLogDto` (backend `audit/viewer`). Names only: no auth user ids, no raw payloads. */
export interface AuditEntry {
  id: string;
  createdAt: string;
  action: string;
  entityType: string;
  actor: { kind: 'MEMBER' | 'SYSTEM' | 'UNKNOWN'; name: string };
  /** The person the change was about, when known. */
  subject: { name: string } | null;
  /** The flow that made the change, for example `admin-invite`. */
  via: string | null;
  changes: AuditChange[];
}

export interface AuditChange {
  field: string;
  before: string | null;
  after: string | null;
  /** Changed, but private: neither value is sent. */
  redacted: boolean;
}

export interface AuditEntryList {
  items: AuditEntry[];
  total: number;
  page: number;
  pageSize: number;
}

/** What the filter bar holds. Dates are `YYYY-MM-DD` from `<input type="date">`, local time. */
export interface AuditFilters {
  actor: string;
  action: string;
  entityType: string;
  from: string;
  to: string;
}

export interface AuditListParams extends AuditFilters {
  page: number;
  pageSize: number;
}
