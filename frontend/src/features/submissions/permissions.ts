/** The permissions behind the review API (ADR 0028). UI shaping only. */
export const SUBMISSION_REVIEW_PERMISSION = 'submission.review';
export const ACHIEVEMENT_PUBLISH_PERMISSION = 'achievement.publish';
/** `content_domains.code` of everything members submit: one of them is enough to review. */
export const SUBMISSION_SECTIONS: readonly string[] = [
  'ACHIEVEMENTS',
  'POSTS',
  'PROJECTS',
  'PUBLICATIONS',
];
