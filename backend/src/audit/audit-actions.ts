/**
 * Action names for `audit_logs.action`, exactly as schema.md §23 lists them. A phase that needs a
 * new action adds it here; services never write a free-form string.
 */
export const AuditAction = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  RESTORE: 'RESTORE',
  PUBLISH: 'PUBLISH',
  UNPUBLISH: 'UNPUBLISH',
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
  RETURN: 'RETURN',
  ISSUE: 'ISSUE',
  REVOKE: 'REVOKE',
  ROLE_ASSIGN: 'ROLE_ASSIGN',
  ROLE_REMOVE: 'ROLE_REMOVE',
  STATUS_CHANGE: 'STATUS_CHANGE',
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

/** `audit_logs.entity_type` values. Added by the phase that first audits each entity. */
export const AuditEntityType = {
  MEMBER: 'member',
  USER_ROLE: 'user_role',
  /** A Department Admin's set of content domains; entity id = the auth user id (ADR 0008 §8). */
  ADMIN_SCOPES: 'admin_scopes',
  /** Entity id = the setting key, e.g. `chapter.email` (ADR 0010 §4). */
  SITE_SETTING: 'site_setting',
  NAVIGATION_ITEM: 'navigation_item',
  /** One sibling group's order; entity id = `<LOCATION>` or `<LOCATION>/<parent id>`. */
  NAVIGATION_ORDER: 'navigation_order',
  PARTNER: 'partner',
  CONTACT_MESSAGE: 'contact_message',
  APPLICATION: 'application',
  EVENT: 'event',
  EVENT_CATEGORY: 'event_category',
  SESSION: 'session',
  TEAM: 'team',
  POSITION_TITLE: 'position_title',
  POSITION: 'position',
  ACHIEVEMENT: 'achievement',
  CERTIFICATE: 'certificate',
  POST: 'post',
  PROJECT: 'project',
  PUBLICATION: 'publication',
  GALLERY_ALBUM: 'gallery_album',
  GALLERY_ITEM: 'gallery_item',
  HISTORY_ENTRY: 'history_entry',
} as const;

export type AuditEntityType =
  (typeof AuditEntityType)[keyof typeof AuditEntityType];

/**
 * System operations audited without a human actor: `audit_logs.actor_user_id` is NULL and
 * `after_data.source` holds one of these names (ADR 0005 §4). Never a stand-in "system user".
 */
export const AuditSystemSource = {
  BOOTSTRAP_SUPER_ADMIN: 'bootstrap-super-admin',
  ROSTER_IMPORT: 'roster-import',
} as const;

export type AuditSystemSource =
  (typeof AuditSystemSource)[keyof typeof AuditSystemSource];
