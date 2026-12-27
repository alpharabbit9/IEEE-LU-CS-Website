import { scrub } from './scrub';

const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

let sentry: Promise<typeof import('@sentry/browser')> | undefined;

/**
 * Sentry is fetched when the first error happens, so a visitor who meets none never downloads it
 * (ADR 0041). Never throws: reporting an error must not cause another.
 */
export async function reportBrowserError(error: unknown): Promise<void> {
  if (!DSN) return;
  try {
    sentry ??= import('@sentry/browser').then((loaded) => {
      loaded.init({
        dsn: DSN,
        environment: process.env.NEXT_PUBLIC_APP_ENV,
        release: process.env.NEXT_PUBLIC_APP_VERSION,
        defaultIntegrations: false,
        integrations: [
          loaded.dedupeIntegration(),
          loaded.linkedErrorsIntegration(),
        ],
        beforeSend: scrub,
      });
      return loaded;
    });
    (await sentry).captureException(error);
  } catch {
    // Blocked or offline.
  }
}
