import Link from 'next/link';
import { NetworkMotif } from '@/components/shared/network-motif';
import { Reveal } from '@/components/shared/reveal';
import { buttonClassName } from '@/components/ui/button';

/** HOME-11. */
export function ClosingCta() {
  return (
    <Reveal as="section" className="page-container">
      <div className="relative isolate overflow-hidden rounded-lg bg-primary-500 text-on-primary">
        <div className="absolute inset-y-0 right-0 -z-10 w-full mask-l-from-10% mask-l-to-90% opacity-30 [--color-border-strong:currentColor] sm:w-2/3">
          <NetworkMotif name="signal" still />
        </div>
        <div className="flex flex-col items-start gap-md p-xl lg:p-3xl">
          <h2 className="max-w-[18ch] type-h1 text-balance">
            Ready to become part of the chapter?
          </h2>
          <p className="max-w-[52ch] type-body-lg text-pretty">
            Send an application. We read every one and answer by email.
          </p>
          <div className="mt-sm flex flex-wrap gap-md">
            <Link
              href="/join"
              className={buttonClassName('secondary', 'px-lg')}
            >
              Join Us
            </Link>
            <Link
              href="/events"
              className={buttonClassName(
                'ghost',
                'border-current px-lg text-on-primary hover:bg-primary-600 hover:text-on-primary active:bg-primary-700',
              )}
            >
              Explore Events
            </Link>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
