export type SubmissionStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'RETURNED'
  | 'REJECTED'
  | 'ARCHIVED';

/** Each phase that brings a content type adds it here. */
export type ContentType = 'ACHIEVEMENT' | 'POST' | 'PROJECT' | 'PUBLICATION';

export const CONTENT_LABELS: Record<ContentType, string> = {
  ACHIEVEMENT: 'Achievement',
  POST: 'Post',
  PROJECT: 'Project',
  PUBLICATION: 'Publication',
};

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Waiting for review',
  UNDER_REVIEW: 'In review',
  APPROVED: 'Published',
  RETURNED: 'Needs changes',
  REJECTED: 'Not accepted',
  ARCHIVED: 'Taken off the website',
};

/** Backend `MySubmissionDto`. */
export interface MySubmission {
  id: string;
  contentType: ContentType;
  contentId: string;
  title: string;
  status: SubmissionStatus;
  feedback: string | null;
  submittedAt: string | null;
  updatedAt: string;
}

/** Backend `SubmissionRowDto`. */
export interface SubmissionRow {
  id: string;
  contentType: ContentType;
  contentId: string;
  title: string;
  status: SubmissionStatus;
  author: { memberId: string; name: string };
  submittedAt: string | null;
}

export interface SubmissionList {
  items: SubmissionRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SubmissionDetail extends SubmissionRow {
  feedback: string | null;
  canPublish: boolean;
  /** Latest first. */
  history: {
    from: SubmissionStatus | null;
    to: SubmissionStatus;
    changedBy: string | null;
    changedAt: string;
    feedback: string | null;
  }[];
}

export type ReviewStep =
  | { step: 'start-review' | 'approve' | 'archive' }
  | { step: 'return' | 'reject'; feedback: string };

/** A reviewer edits what waits for them or is public, never a member's draft (SUB-05). */
export const canCorrect = (status: SubmissionStatus): boolean =>
  ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'].includes(status);
