/** The part of a Sentry event this website sends; both Sentry packages share the shape. */
interface MonitoredEvent {
  exception?: { values?: { type?: string; value?: string }[] };
  message?: string;
  request?: unknown;
  user?: unknown;
  breadcrumbs?: unknown;
  extra?: unknown;
  contexts?: unknown;
  server_name?: string;
}

// An address, or a run of digits long enough to be a phone number or a student id.
const PERSONAL = /[^\s@"'<>()]+@[^\s@"'<>()]+\.[a-z]{2,}|\+?\d[\d\s-]{7,}\d/gi;
const clean = (text: string | undefined) =>
  text?.replace(PERSONAL, '[REMOVED]');

/** Keeps the error and where it happened; drops who, from where and with what (NFR-05). */
export function scrub<T extends MonitoredEvent>(event: T): T {
  const kept = { ...event, message: clean(event.message) };
  delete kept.request;
  delete kept.user;
  delete kept.breadcrumbs;
  delete kept.extra;
  delete kept.contexts;
  delete kept.server_name;
  if (event.exception?.values) {
    kept.exception = {
      ...event.exception,
      values: event.exception.values.map((one) => ({
        ...one,
        value: clean(one.value),
      })),
    };
  }
  return kept;
}
