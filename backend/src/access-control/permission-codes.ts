/**
 * Permission codes used by `@RequirePermission()`. `prisma/seed.ts` seeds the same codes with their
 * role mappings (RD-10, ADR 0005 §5); `permission-codes.spec.ts` asserts the two never drift.
 * A phase that guards a new endpoint adds its code here and its rows to the seed.
 */

/** Admin accounts & role assignment: Super Admin only (prd.md §3.4, ADR 0008 §2). */
export const ADMIN_MANAGE_PERMISSION = 'admin.manage';

/**
 * Sponsors and collaborations: every admin role, with a Department Admin held to their sections
 * (prd.md §3.4, ADR 0013 §1).
 */
export const PARTNER_MANAGE_PERMISSION = 'partner.manage';

/** Join applications: Executive Admin and above (prd.md §3.4, ADR 0016 §1). */
export const APPLICATION_READ_PERMISSION = 'application.read';
export const APPLICATION_REVIEW_PERMISSION = 'application.review';

/** Contact form messages: Executive Admin and above (ADR 0015 §4). */
export const CONTACT_MANAGE_PERMISSION = 'contact.manage';

/** Audit log viewer: Executive Admin and above (ADM-06, plan.md Phase 07). */
export const AUDIT_READ_PERMISSION = 'audit.read';

/** Website settings and header/footer navigation: Super Admin only (prd.md §3.4, ADR 0010 §1). */
export const SETTINGS_MANAGE_PERMISSION = 'settings.manage';

/** Members: Executive Admin and above (prd.md §3.4, ADR 0019 §1). */
export const MEMBER_READ_PERMISSION = 'member.read';
/** Edits a member's details and photo. */
export const MEMBER_UPDATE_PERMISSION = 'member.update';
/** Creates, changes the status of, removes and restores members. */
export const MEMBER_MANAGE_PERMISSION = 'member.manage';

/**
 * Events: every admin role, with a Department Admin held to the EVENTS section (prd.md §3.4,
 * ADR 0021 §1).
 */
export const EVENT_READ_PERMISSION = 'event.read';
export const EVENT_CREATE_PERMISSION = 'event.create';
export const EVENT_UPDATE_PERMISSION = 'event.update';
export const EVENT_PUBLISH_PERMISSION = 'event.publish';
export const EVENT_ARCHIVE_PERMISSION = 'event.archive';
export const EVENT_CATEGORY_MANAGE_PERMISSION = 'event.category.manage';
/**
 * Reviewing what members submit: every admin role, with a Department Admin held to the sections of
 * the content (prd.md §3.4, ADR 0028 §2). Putting it on the site also needs the publish permission of
 * its type.
 */
export const SUBMISSION_REVIEW_PERMISSION = 'submission.review';
export const ACHIEVEMENT_PUBLISH_PERMISSION = 'achievement.publish';
export const POST_PUBLISH_PERMISSION = 'post.publish';
export const PROJECT_PUBLISH_PERMISSION = 'project.publish';
export const PUBLICATION_PUBLISH_PERMISSION = 'publication.publish';
/** Certificates: Executive Admin and above (CER-01, prd.md §3.4, ADR 0030 §2). */
export const CERTIFICATE_ISSUE_PERMISSION = 'certificate.issue';
export const CERTIFICATE_REVOKE_PERMISSION = 'certificate.revoke';
export const POSITION_MANAGE_PERMISSION = 'position.manage';
export const EVENT_PARTICIPATION_MANAGE_PERMISSION =
  'event.participation.manage';
export const EVENT_REGISTRATION_READ_PERMISSION = 'event.registration.read';
/**
 * Albums, photos and videos: every admin role, with a Department Admin held to the GALLERY section
 * (GAL-05, ADR 0035 §1).
 */
export const GALLERY_MANAGE_PERMISSION = 'gallery.manage';
/** The timeline: as the gallery, with the HISTORY section (HIS-04, ADR 0036 §1). */
export const HISTORY_MANAGE_PERMISSION = 'history.manage';
