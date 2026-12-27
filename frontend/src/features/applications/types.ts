export type ApplicationStatus =
  'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
/** `OPEN` is everything nobody has decided yet. */
export type ApplicationFilter = ApplicationStatus | 'OPEN';

/** `GET /admin/applications` */
export interface ApplicationSummary {
  id: string;
  name: string;
  email: string;
  department: string;
  batch: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface ApplicationList {
  items: ApplicationSummary[];
  total: number;
  page: number;
  pageSize: number;
}

/** `GET /admin/applications/:id` */
export interface ApplicationDetail extends ApplicationSummary {
  phone: string;
  studentId: string;
  ieeeMembershipNumber: string | null;
  interests: string;
  motivation: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
}

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export type ReviewStep =
  | { step: 'start-review' }
  | { step: 'approve' }
  | { step: 'reject'; note: string };
