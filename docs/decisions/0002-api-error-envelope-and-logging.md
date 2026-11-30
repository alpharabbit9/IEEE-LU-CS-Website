# 0002 — API error envelope, request id and logging

- **Status:** Accepted, 2026-09-30 (Phase 00; consequence of Architecture §48 and AGENTS.md §8)
- **Scope:** the shape every failing API request returns, and how the backend logs

## Context

Architecture §48 lists the error classes (400, 401, 403, 404, 409, 422, 429, 500) and example stable codes, but not the response shape. Later phases and the frontend depend on one shape, so it is fixed now.

## Decision

### Error envelope

Every error response, including unknown routes (inside and outside `/api`), malformed JSON, validation failures and rate limiting, has this body:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "Validation failed",
  "details": [{ "field": "email", "messages": ["email must be an email"] }],
  "requestId": "0b6f6f1e-…",
  "timestamp": "2026-09-30T09:00:00.000Z",
  "path": "/api/v1/…"
}
```

- `details` appears only for validation errors (one entry per field, dotted path for nested fields).
- `path` never includes the query string, which may carry personal data.
- Unexpected errors always return `500 INTERNAL_ERROR` with the message "Internal server error". The stack goes to the server log only. No stack trace is ever sent.
- Clients branch on `code`, never on `message`.

Codes by status: 400 `VALIDATION_ERROR`, 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `CONFLICT`, 422 `BUSINESS_RULE_VIOLATION`, 429 `RATE_LIMITED`, other 4xx `REQUEST_REJECTED`, 5xx `INTERNAL_ERROR`.

Domain codes (`INSUFFICIENT_PERMISSION`, `RESOURCE_OUTSIDE_ADMIN_SCOPE`, `EVENT_CAPACITY_REACHED`, …) are added by the phase that first throws each one, which extends the filter then (Phase 03 for the authorization codes).

### Health endpoint

`GET /api/v1/health` returns `200 {status:"ok", db:"up", timestamp}`. When the database ping fails it returns **`503`** with `{status:"error", db:"down", timestamp}` so monitors and load balancers see the failing dependency. The 503 body is the health payload, not the error envelope.

### Request id

Every request gets an id, echoed in the `X-Request-Id` response header and in `requestId` of error bodies. A caller-supplied id (for example from the Next.js proxy) is kept only if it matches `[A-Za-z0-9._-]{8,64}`; otherwise a UUID replaces it, so callers cannot forge log lines. The id is available to service code through `AsyncLocalStorage` and is added to every log line.

### Logging

One JSON object per line on stdout: `timestamp`, `level`, `message`, `context`, `request_id`, plus extra fields. One `request completed` line per request with `method`, `route` (no query string), `status_code`, `response_time_ms`. Keys whose names suggest secrets (`password`, `secret`, `token`, `authorization`, `cookie`, `api key`, `service role`) are replaced by `[REDACTED]`. `LOG_LEVEL` (`debug|info|warn|error|silent`) controls volume.

The logger is a small in-repo `LoggerService` (`common/logging`), so **no logging library is added**. If structured-log needs grow (transports, sampling), propose `pino` then.

## Consequences

- The frontend can build one error handler on `code` and `details`.
- Tests cover each branch (`backend/test/error-handling.e2e-spec.ts`, `all-exceptions.filter.spec.ts`).
- Sentry (Phase 45) attaches to the same filter and request id.
