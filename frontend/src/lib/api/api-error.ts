/** The backend's single error envelope (ADR 0002). Clients branch on `code`, never on `message`. */
export interface ErrorEnvelope {
  statusCode: number;
  code: string;
  message: string;
  details?: { field: string; messages: string[] }[];
  requestId: string | null;
}

function isEnvelope(body: unknown): body is ErrorEnvelope {
  return (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as { code?: unknown }).code === 'string'
  );
}

/** A non-2xx answer from the API. `body` is the error envelope when the API sent one. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`API request failed with status ${status}`);
    this.name = 'ApiError';
  }

  get code(): string | undefined {
    return isEnvelope(this.body) ? this.body.code : undefined;
  }

  get details(): ErrorEnvelope['details'] {
    return isEnvelope(this.body) ? this.body.details : undefined;
  }
}
