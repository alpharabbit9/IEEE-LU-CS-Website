import { ApiError } from '@/lib/api/api-error';

/** Plain language for every way a committee request can fail (ADM-01). */
export function committeeErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'POSITION_EXISTS':
        return 'This member already holds this position in this session.';
      case 'POSITION_ALREADY_ENDED':
        return 'This position has already ended. Reload the page.';
      case 'ORGANIZATION_ITEM_EXISTS':
        return 'There is already one with this name.';
      case 'ORGANIZATION_ITEM_IN_USE':
        return 'Positions refer to this, so it cannot be deleted. Switch it off instead.';
    }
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
