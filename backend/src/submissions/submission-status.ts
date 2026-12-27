/** SUB-01, Architecture §32. `APPROVED` is what the documents also call Published (RD-09). */
export const SUBMISSION_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'RETURNED',
  'REJECTED',
  'ARCHIVED',
] as const;

export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

/** What reviewers see: a draft is still the author's own business. */
export const REVIEWABLE_STATUSES = SUBMISSION_STATUSES.filter(
  (status) => status !== 'DRAFT',
);

const NEXT: Record<SubmissionStatus, readonly SubmissionStatus[]> = {
  DRAFT: ['SUBMITTED'],
  SUBMITTED: ['UNDER_REVIEW'],
  UNDER_REVIEW: ['APPROVED', 'RETURNED', 'REJECTED'],
  RETURNED: ['SUBMITTED'],
  APPROVED: ['ARCHIVED'],
  REJECTED: [],
  // Only something that was public can be archived, so coming back means being public again.
  ARCHIVED: ['APPROVED'],
};

export function canMove(from: SubmissionStatus, to: SubmissionStatus): boolean {
  return NEXT[from].includes(to);
}

export const canAuthorEdit = (status: SubmissionStatus): boolean =>
  status === 'DRAFT' || status === 'RETURNED';

/** A reviewer edits what is in front of them or already public, never a member's draft (SUB-05). */
export const canReviewerEdit = (status: SubmissionStatus): boolean =>
  status === 'SUBMITTED' || status === 'UNDER_REVIEW' || status === 'APPROVED';
