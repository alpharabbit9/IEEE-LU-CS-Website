import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { GALLERY_API } from './hooks/use-gallery';

export const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_PHOTO_MB = 15;
/** The API hands out this many addresses at a time. */
export const TICKETS_PER_REQUEST = 50;

export interface Ticket {
  uploadId: string;
  url: string;
}

/** What is wrong with a file before anything is sent; null = nothing. */
export function photoProblem(file: Pick<File, 'type' | 'size'>): string | null {
  if (!PHOTO_TYPES.includes(file.type)) {
    return 'Not a picture we can use. Choose a PNG, JPEG or WebP.';
  }
  if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
    return `Larger than ${MAX_PHOTO_MB} MB.`;
  }
  return null;
}

export const requestTickets = (albumId: string, count: number) =>
  browserApi<{ uploads: Ticket[]; firstOrder: number }>(
    `${GALLERY_API}/albums/${albumId}/uploads`,
    { method: 'POST', body: { count } },
  );

/**
 * Sends the file straight to storage, not through this website, with the one-time address the API
 * gave (ADR 0035 §2). `fetch` cannot report how far an upload is, XMLHttpRequest can.
 */
export function putFile(
  url: string,
  file: File,
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    signal.addEventListener('abort', abort);
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(total ? loaded / total : 0);
    request.onload = () =>
      request.status < 300
        ? resolve()
        : reject(new ApiError(request.status, null));
    request.onerror = () => reject(new Error('The connection was lost.'));
    request.onabort = () => reject(new DOMException('Cancelled', 'AbortError'));
    request.onloadend = () => signal.removeEventListener('abort', abort);
    request.open('PUT', url);
    request.setRequestHeader('Content-Type', file.type);
    request.send(file);
  });
}

export const finishPhoto = (
  albumId: string,
  uploadId: string,
  displayOrder: number,
) =>
  browserApi(`${GALLERY_API}/albums/${albumId}/photos`, {
    method: 'POST',
    body: { uploadId, displayOrder },
  });

export const forgetUpload = (albumId: string, uploadId: string) =>
  browserApi(`${GALLERY_API}/albums/${albumId}/uploads/${uploadId}`, {
    method: 'DELETE',
  });
