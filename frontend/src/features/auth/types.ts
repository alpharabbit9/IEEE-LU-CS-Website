/** `GET /api/v1/me/session` (backend `SessionDto`). */
export interface Session {
  member: {
    id: string;
    slug: string;
    fullName: string;
    preferredName: string | null;
    photoUrl: string | null;
    membershipStatus: string;
  };
  roles: string[];
  permissions: string[];
  scopes: string[];
}

/**
 * What an auth Server Action returns when it does not redirect. `message` goes in the form's
 * alert; `fieldErrors` go under the named fields.
 */
export type FormResult<Field extends string = string> =
  | { ok: true }
  | {
      ok: false;
      message: string;
      fieldErrors?: Partial<Record<Field, string>>;
    };
