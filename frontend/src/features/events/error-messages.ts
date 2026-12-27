import { ApiError } from '@/lib/api/api-error';

/** Plain language for every way an event request can fail (ADM-01). */
export function eventErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'EVENT_VENUE_REQUIRED':
        return 'Visitors need to know where to go. Enter a venue, or mark the event as online, and save it first.';
      case 'EVENT_PARTICIPATION_EXISTS':
        return 'Someone you chose already has this role at the event. Nobody was changed.';
      case 'EVENT_CATEGORY_EXISTS':
        return 'There is already a category with this name.';
      case 'UNSUPPORTED_IMAGE':
        return 'This file is not a picture we can use. Choose a PNG, JPEG or WebP.';
      case 'UNSUPPORTED_DOCUMENT':
        return 'This file is not a PDF. Export the report as a PDF and try again.';
      case 'STORAGE_UNAVAILABLE':
        return 'Files cannot be saved right now. Try again in a few minutes.';
    }
    if (error.status === 413) return 'This file is too large.';
    if (error.status === 400) return 'Check the highlighted fields.';
    if (error.status === 403) {
      return 'You do not manage events. Ask a Super Admin for access.';
    }
    if (error.status === 404) {
      return 'This was removed in the meantime. Reload the page.';
    }
  }
  return 'Something went wrong. Try again.';
}

/** For the public registration form. */
export function registrationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'EVENT_ALREADY_REGISTERED':
        return 'You are already registered for this event. Look for the confirmation in your email.';
      case 'EVENT_CAPACITY_REACHED':
        return 'The last place was just taken.';
      case 'EVENT_REGISTRATION_NOT_OPEN':
        return 'Registration for this event is not open.';
      case 'SUBMITTED_TOO_FAST':
        return 'That was very quick. Please press Register again.';
    }
    if (error.status === 429) {
      return 'Too many registrations came from this network. Try again in ten minutes.';
    }
    if (error.status === 404) {
      return 'This event does not take registrations any more.';
    }
    if (error.status === 400) return 'Check the highlighted fields.';
  }
  return 'You are not registered yet. Your answers are still here; try again in a moment.';
}
