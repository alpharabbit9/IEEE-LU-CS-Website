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
} as const;

export type AuditEntityType =
  (typeof AuditEntityType)[keyof typeof AuditEntityType];
