import { Alert } from '@/components/ui/alert';

/** Shown instead of the shell when the API could not tell who is signed in (ADM-01: plain words). */
export function DashboardUnavailable() {
  return (
    <div className="page-container flex justify-center py-2xl">
      <div className="flex w-full max-w-128 flex-col gap-md">
        <h1 className="type-h2 text-primary">The dashboard couldn’t load</h1>
        <Alert variant="error">
          The server didn’t answer. Reload the page to try again. If it keeps
          happening, let the website team know.
        </Alert>
      </div>
    </div>
  );
}
