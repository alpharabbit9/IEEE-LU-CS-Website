import Link from 'next/link';

/** HOME-11: one flat band across the page, with the one thing to do. */
export function ClosingCta() {
  return (
    <section className="bg-primary-500 text-on-primary [--focus-ring-color:var(--text-on-primary)]">
      <div className="page-container flex flex-col items-start gap-xl py-3xl lg:flex-row lg:items-end lg:justify-between lg:py-4xl">
        <div className="flex flex-col gap-md">
          <h2 className="max-w-[16ch] type-hero text-balance">
            Come and build with us
          </h2>
          <p className="max-w-[52ch] type-body-lg text-pretty">
            Send an application. We read every one and answer by email.
          </p>
        </div>
        <Link
          href="/join"
          className="inverse-surface inline-flex min-h-14 items-center px-xl type-h4 transition-colors duration-fast hover:bg-(--text-inverse) hover:text-on-primary"
        >
          Apply to join
        </Link>
      </div>
    </section>
  );
}
