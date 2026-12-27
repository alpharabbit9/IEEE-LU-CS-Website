import type { Instrumentation } from 'next';

/** Errors in pages, Server Actions and route handlers go to Sentry when a DSN is set (ADR 0041). */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.SENTRY_DSN) return;
  const [Sentry, { scrub }] = await Promise.all([
    import('@sentry/node'),
    import('@/lib/monitoring/scrub'),
  ]);
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.APP_ENV,
    release: process.env.APP_VERSION,
    defaultIntegrations: false,
    integrations: [
      Sentry.dedupeIntegration(),
      Sentry.linkedErrorsIntegration(),
    ],
    beforeSend: scrub,
  });
}

export const onRequestError: Instrumentation.onRequestError = async (
  error,
  _request,
  { routePath, routeType },
) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.SENTRY_DSN) return;
  const Sentry = await import('@sentry/node');
  // The route's pattern, such as /members/[slug], never the address itself.
  Sentry.captureException(error, { tags: { routePath, routeType } });
};
