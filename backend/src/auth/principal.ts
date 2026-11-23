/**
 * The authenticated caller, always resolved from PostgreSQL — never from the JWT (ADR 0005 §1,
 * Architecture.md §24–25). A role claim inside the token is ignored.
 */
export interface Principal {
  /** Supabase auth user id (`sub`). The key for `user_roles` and `admin_scopes`. */
  readonly userId: string;
  readonly memberId: string;
  readonly slug: string;
  readonly fullName: string;
  readonly preferredName: string | null;
  readonly photoUrl: string | null;
  /** `membership_statuses.code`. Never used for authorization (schema.md §2.3). */
  readonly membershipStatus: string;
  /** `roles.code` values held by this user. */
  readonly roles: readonly string[];
  /** `permissions.code` values reached through `user_roles` → `role_permissions`. */
  readonly permissions: readonly string[];
  /** `content_domains.code` values from `admin_scopes` (ROLE-02). */
  readonly scopes: readonly string[];
}

declare module 'express' {
  interface Request {
    /** Set by `JwtAuthGuard`; absent on `@Public()` routes. */
    principal?: Principal;
  }
}
