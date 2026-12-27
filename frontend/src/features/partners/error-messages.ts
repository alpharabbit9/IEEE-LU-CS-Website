import { ApiError } from '@/lib/api/api-error';

/** Plain language for every way a partner request can fail (ADM-01). */
export function partnerErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'UNSUPPORTED_IMAGE') {
      return 'This file is not a picture we can use. Choose a PNG, JPEG or WebP.';
    }
    if (error.status === 413) {
      return 'This picture is larger than 2 MB. Choose a smaller one.';
    }
    if (error.code === 'STORAGE_UNAVAILABLE') {
      return 'Pictures cannot be saved right now. Try again in a few minutes.';
    }
    if (error.status === 400) return 'Check the highlighted fields.';
    if (error.status === 403) {
      return 'You do not manage this section. Ask a Super Admin for access.';
    }
    if (error.status === 404) {
      return 'This entry was removed in the meantime. The list has been refreshed.';
    }
  }
  return 'Something went wrong. Try again.';
}
