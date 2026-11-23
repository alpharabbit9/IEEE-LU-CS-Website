/**
 * Stable application error codes (Architecture §48). Clients branch on `code`, never on `message`.
 * Domain codes such as EVENT_CAPACITY_REACHED or INSUFFICIENT_PERMISSION are added by the phase
 * that first throws them.
 */
export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  INSUFFICIENT_PERMISSION: 'INSUFFICIENT_PERMISSION',
  RESOURCE_OUTSIDE_ADMIN_SCOPE: 'RESOURCE_OUTSIDE_ADMIN_SCOPE',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  BUSINESS_RULE_VIOLATION: 'BUSINESS_RULE_VIOLATION',
  RATE_LIMITED: 'RATE_LIMITED',
  REQUEST_REJECTED: 'REQUEST_REJECTED',
  AUTH_PROVIDER_UNAVAILABLE: 'AUTH_PROVIDER_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: ErrorCode.VALIDATION_ERROR,
  401: ErrorCode.UNAUTHENTICATED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  409: ErrorCode.CONFLICT,
  422: ErrorCode.BUSINESS_RULE_VIOLATION,
  429: ErrorCode.RATE_LIMITED,
};

export function codeForStatus(status: number): ErrorCode {
  if (status >= 500) return ErrorCode.INTERNAL_ERROR;
  return CODE_BY_STATUS[status] ?? ErrorCode.REQUEST_REJECTED;
}

const KNOWN_CODES = new Set<string>(Object.values(ErrorCode));

/** Narrows a value carried on a thrown exception to a code this application actually defines. */
export function asErrorCode(value: unknown): ErrorCode | undefined {
  return typeof value === 'string' && KNOWN_CODES.has(value)
    ? (value as ErrorCode)
    : undefined;
}
