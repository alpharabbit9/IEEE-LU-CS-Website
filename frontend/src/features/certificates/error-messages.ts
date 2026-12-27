import { ApiError } from '@/lib/api/api-error';

/** Plain language for every way a certificate request can fail (ADM-01). */
export function certificateErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'CERTIFICATE_ALREADY_ISSUED':
        return 'This person already has a valid certificate for this.';
      case 'CERTIFICATE_ALREADY_REVOKED':
        return 'This certificate is already revoked. Reload the page.';
    }
    if (error.status === 400) {
      return error.details?.[0]?.messages[0] ?? 'Check what you entered.';
    }
    if (error.status === 403) return 'You are not allowed to do this.';
    if (error.status === 404) {
      return 'This is no longer on record. Reload the page.';
    }
  }
  return 'Something went wrong. Try again.';
}
