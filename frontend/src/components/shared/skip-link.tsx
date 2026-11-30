/** First focusable element on every page; hidden until it receives keyboard focus. */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="focus-ring-inverse type-small text-on-primary focus:bg-primary-500 focus:px-md focus:py-sm sr-only focus:not-sr-only focus:fixed focus:top-sm focus:left-sm focus:z-50 focus:rounded-sm"
    >
      Skip to main content
    </a>
  );
}
