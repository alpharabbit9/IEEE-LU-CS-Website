'use client';

import { useEffect, useRef } from 'react';

const FORMAT = new Intl.NumberFormat('en-GB');
/** design.md §8 gives a count-up `duration-slow`; the token is read, so the two cannot part. */
const FALLBACK_MS = 320;

/**
 * Counts from 0 to its value the first time it is scrolled to (HOME-04). The server sends the
 * final number, and it stays put without scripts, with reduced motion, or when already on screen.
 */
export function CountUp({
  value,
  suffix = '',
  duration: ownDuration,
}: {
  value: number;
  /** Stands behind the number all the time, such as the plus in "5+". */
  suffix?: string;
  /** In milliseconds, where the count itself is the thing to watch. */
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      value === 0 ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      element.getBoundingClientRect().top < window.innerHeight
    ) {
      return;
    }
    let frame = 0;
    const show = (number: number) => {
      element.textContent = FORMAT.format(number) + suffix;
    };
    const duration =
      ownDuration ??
      (Number.parseFloat(
        getComputedStyle(element).getPropertyValue('--duration-slow'),
      ) ||
        FALLBACK_MS);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      let start: number | null = null;
      const tick = (now: number) => {
        start ??= now;
        const progress = Math.min(1, (now - start) / duration);
        show(Math.round(value * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    show(0);
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      show(value);
    };
  }, [value, suffix, ownDuration]);

  return (
    <>
      <span className="sr-only">{FORMAT.format(value) + suffix}</span>
      <span ref={ref} aria-hidden data-count-up>
        {FORMAT.format(value) + suffix}
      </span>
    </>
  );
}
