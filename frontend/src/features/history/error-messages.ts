import { ApiError } from '@/lib/api/api-error';

/** Plain language for every way a history request can fail (ADM-01). */
export function historyErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'UNSUPPORTED_IMAGE') {
      return 'This file is not a picture we can use. Choose a PNG, JPEG or WebP.';
    }
    if (error.code === 'STORAGE_UNAVAILABLE') {
      return 'Pictures cannot be saved right now. Try again in a few minutes.';
    }
    if (error.status === 413) return 'This picture is larger than 5 MB.';
    if (error.status === 400) {
      return 'Check what you entered. A linked record may have been taken off the website.';
    }
    if (error.status === 403) {
      return 'You do not manage the history. Ask a Super Admin for access.';
    }
    if (error.status === 404) {
      return 'This was removed in the meantime. Reload the page.';
    }
  }
  return 'Something went wrong. Try again.';
}
