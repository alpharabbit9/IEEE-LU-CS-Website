import { ApiError } from '@/lib/api/api-error';

/** Plain language for every way a submission request can fail (ADM-01). */
export function submissionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'SUBMISSION_TRANSITION_INVALID':
        return 'Someone moved this on in the meantime. The page now shows where it stands.';
      case 'SUBMISSION_LOCKED':
        return 'This can’t be edited at the moment.';
      case 'RESOURCE_OUTSIDE_ADMIN_SCOPE':
        return 'This belongs to a section you do not manage.';
      case 'UNSUPPORTED_IMAGE':
        return 'Choose a PDF, PNG, JPEG or WebP file.';
    }
    if (error.status === 413) return 'This file is too large.';
    if (error.status === 400) {
      return error.details?.[0]?.messages[0] ?? 'Check the highlighted fields.';
    }
    if (error.status === 403) return 'You are not allowed to do this.';
    if (error.status === 404) {
      return 'This was removed in the meantime. Reload the page.';
    }
  }
  return 'Something went wrong. Try again.';
}
