import { ApiError } from '@/lib/api/api-error';

/** Plain language for every way a gallery request can fail (ADM-01). */
export function galleryErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'EVENT_ALBUM_EXISTS':
        return 'This event already has an album. Add the photos there.';
      case 'GALLERY_ALBUM_FULL':
        return 'This album is full. Start another one for the rest.';
      case 'UNSUPPORTED_IMAGE':
        return 'This file is not a picture we can use. Choose a PNG, JPEG or WebP.';
      case 'UPLOAD_NOT_FOUND':
        return 'The file did not arrive. Try it again.';
      case 'STORAGE_UNAVAILABLE':
        return 'Photos cannot be saved right now. Try again in a few minutes.';
    }
    if (error.status === 413) return 'This photo is larger than 15 MB.';
    if (error.status === 429) return 'Too many at once. Try again in a minute.';
    if (error.status === 400) return 'Check what you entered and try again.';
    if (error.status === 403) {
      return 'You do not manage the gallery. Ask a Super Admin for access.';
    }
    if (error.status === 404) {
      return 'This was removed in the meantime. Reload the page.';
    }
  }
  return 'Something went wrong. Try again.';
}
