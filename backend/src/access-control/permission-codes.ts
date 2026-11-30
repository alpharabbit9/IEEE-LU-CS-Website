/**
 * Permission codes used by `@RequirePermission()`. `prisma/seed.ts` seeds the same codes with their
 * role mappings (RD-10, ADR 0005 §5); `permission-codes.spec.ts` asserts the two never drift.
 * A phase that guards a new endpoint adds its code here and its rows to the seed.
 */

/** Admin accounts & role assignment: Super Admin only (prd.md §3.4, ADR 0008 §2). */
export const ADMIN_MANAGE_PERMISSION = 'admin.manage';

/** Audit log viewer: Executive Admin and above (ADM-06, plan.md Phase 07). */
export const AUDIT_READ_PERMISSION = 'audit.read';

/** Website settings and header/footer navigation: Super Admin only (prd.md §3.4, ADR 0010 §1). */
export const SETTINGS_MANAGE_PERMISSION = 'settings.manage';
