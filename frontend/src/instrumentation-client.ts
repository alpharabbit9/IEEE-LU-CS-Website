import { reportBrowserError } from '@/lib/monitoring/report-browser-error';

// Next runs this before the page becomes interactive.
window.addEventListener('error', ({ error }) => {
  if (error) void reportBrowserError(error);
});
window.addEventListener('unhandledrejection', ({ reason }) => {
  void reportBrowserError(reason);
});
