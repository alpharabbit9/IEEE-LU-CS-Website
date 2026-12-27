import { describe, expect, it } from '@jest/globals';
import {
  canAuthorEdit,
  canMove,
  canReviewerEdit,
  SUBMISSION_STATUSES,
} from './submission-status.js';

describe('submission states (SUB-01, Architecture §32)', () => {
  it('allows exactly the documented moves', () => {
    const allowed = SUBMISSION_STATUSES.flatMap((from) =>
      SUBMISSION_STATUSES.filter((to) => canMove(from, to)).map(
        (to) => `${from} > ${to}`,
      ),
    );
    expect(allowed).toEqual([
      'DRAFT > SUBMITTED',
      'SUBMITTED > UNDER_REVIEW',
      'UNDER_REVIEW > APPROVED',
      'UNDER_REVIEW > RETURNED',
      'UNDER_REVIEW > REJECTED',
      'APPROVED > ARCHIVED',
      'RETURNED > SUBMITTED',
      'ARCHIVED > APPROVED',
    ]);
  });

  it('lets the author and a reviewer never edit at the same time', () => {
    for (const status of SUBMISSION_STATUSES) {
      expect(canAuthorEdit(status) && canReviewerEdit(status)).toBe(false);
    }
  });
});
