import * as Sentry from '@sentry/node';
import { getRequestId } from '../logging/request-context.js';

export interface MonitoringOptions {
  dsn: string | undefined;
  environment: string;
  release: string | undefined;
}

// An address, or a run of digits long enough to be a phone number or a student id.
const PERSONAL = /[^\s@"'<>()]+@[^\s@"'<>()]+\.[a-z]{2,}|\+?\d[\d\s-]{7,}\d/gi;

/**
 * What leaves the server is an allow-list: the error, where it happened, and the request id that
 * leads to our own log line. No address, header, body, user or breadcrumb (Architecture.md §65).
 */
export function scrub(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  const clean = (text: string | undefined) =>
    text?.replace(PERSONAL, '[REMOVED]');
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    release: event.release,
    environment: event.environment,
    tags: event.tags,
    message: clean(event.message),
    exception: event.exception && {
      values: event.exception.values?.map(
        ({ type, value, mechanism, stacktrace }) => ({
          type,
          value: clean(value),
          mechanism: mechanism && {
            type: mechanism.type,
            handled: mechanism.handled,
          },
          stacktrace: stacktrace && {
            frames: stacktrace.frames?.map(
              ({ filename, function: name, lineno, colno, in_app }) => ({
                filename,
                function: name,
                lineno,
                colno,
                in_app,
              }),
            ),
          },
        }),
      ),
    },
  };
}

/** Does nothing without a DSN, so development and tests send nothing. */
export function startMonitoring({
  dsn,
  environment,
  release,
}: MonitoringOptions): void {
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment,
    release,
    // Only what reports crashes; the usual set also records requests and queries.
    defaultIntegrations: false,
    integrations: [
      Sentry.linkedErrorsIntegration(),
      Sentry.dedupeIntegration(),
      Sentry.onUncaughtExceptionIntegration(),
      Sentry.onUnhandledRejectionIntegration(),
    ],
    beforeSend: scrub,
  });
}

export function reportError(error: unknown): void {
  if (!Sentry.isInitialized()) return;
  const requestId = getRequestId();
  Sentry.captureException(error, {
    tags: requestId ? { request_id: requestId } : {},
  });
}
