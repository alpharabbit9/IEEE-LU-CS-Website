import Image from 'next/image';
import Link from 'next/link';
import { buttonClassName } from '@/components/ui/button';

/**
 * HOME-11: the one thing to do, on a window over a photo. The photo stays where it is on the screen
 * while the section scrolls over it: it is fixed, and `clip-path` cuts it to the section
 * (`background-attachment: fixed` does nothing on an iPhone). With reduced motion it scrolls along.
 * To change the photo, replace public/assets/home/closing.webp.
 */
export function ClosingCta() {
  return (
    <section className="inverse-surface relative isolate flex min-h-[75svh] items-center [clip-path:inset(1px_0)]">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh motion-reduce:absolute motion-reduce:h-full print:absolute print:h-full"
      >
        <Image
          src="/assets/home/closing.webp"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-surface-inverse/90 via-surface-inverse/65 to-surface-inverse/25 max-lg:from-surface-inverse/85 max-lg:via-surface-inverse/75 max-lg:to-surface-inverse/60"
      />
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
          className={buttonClassName('primary', 'min-h-14 px-xl type-h4')}
        >
          Apply to join
        </Link>
      </div>
    </section>
  );
}
