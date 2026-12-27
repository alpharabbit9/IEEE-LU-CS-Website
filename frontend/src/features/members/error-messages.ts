import { ApiError } from '@/lib/api/api-error';

/** Plain language for every way a member request can fail (ADM-01). */
export function memberErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'EMAIL_ALREADY_REGISTERED':
        return 'Another member already has this email address. They may be in the removed list.';
      case 'STUDENT_ID_ALREADY_REGISTERED':
        return 'Another member already has this student ID. They may be in the removed list.';
      case 'IEEE_ID_ALREADY_REGISTERED':
        return 'Another member already has this IEEE number. They may be in the removed list.';
      case 'MEMBER_EMAIL_LINKED':
        return 'This member signs in with this email address, so it cannot be changed here.';
      case 'MEMBER_HAS_ADMIN_ROLE':
        return 'This member has an admin role. A Super Admin must take the role away first.';
      case 'UNSUPPORTED_IMAGE':
        return 'This file is not a picture we can use. Choose a PNG, JPEG or WebP.';
      case 'STORAGE_UNAVAILABLE':
        return 'Pictures cannot be saved right now. Try again in a few minutes.';
    }
    if (error.status === 413) {
      return 'This picture is larger than 4 MB. Choose a smaller one.';
    }
    if (error.status === 400) return 'Check the highlighted fields.';
    if (error.status === 403) return 'You are not allowed to do this.';
    if (error.status === 404) {
      return 'This member was removed in the meantime. Go back to the list.';
    }
  }
  return 'Something went wrong. Try again.';
}

/** Puts the API's field messages next to the fields the form has. */
export function eachFieldError(
  error: unknown,
  report: (field: string, message: string) => void,
): void {
  if (!(error instanceof ApiError)) return;
  for (const { field, messages } of error.details ?? []) {
    report(field, messages[0]);
  }
}
