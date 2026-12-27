import { ApiError } from '@/lib/api/api-error';

/** For the public form. */
export function applyErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'APPLICATION_ALREADY_OPEN':
        return 'We already have an application from this email address. We will email you when there is a decision.';
      case 'SUBMITTED_TOO_FAST':
        return 'That was very quick. Please send your application again.';
    }
    if (error.status === 429) {
      return 'Too many applications were sent from here. Try again in ten minutes.';
    }
    if (error.status === 400) return 'Check the highlighted fields.';
  }
  return 'Your application was not sent. Your answers are still here; try again in a moment.';
}

/** For the admin deciding on an application. */
export function reviewErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'EMAIL_ALREADY_REGISTERED':
        return 'This person already has a member account. Reject the application with a note that says so.';
      case 'APPLICANT_MATCH_CONFLICT':
        return 'A member record with a different name, or a removed one, already has this email address, student ID or IEEE number. Check the details with the applicant.';
      case 'APPLICATION_TRANSITION_INVALID':
        return 'Someone else has just moved this application on. Its current status is shown now.';
      case 'INVITE_NOT_SENT':
        return 'The invitation could not be sent to this address. Nothing was changed.';
    }
    if (error.status === 429) {
      return 'Too many invitations were sent in a short time. Nothing was changed; try again later.';
    }
    if (error.status === 403) return 'You may not decide on applications.';
  }
  return 'That did not work, and nothing was changed. Try again in a moment.';
}
