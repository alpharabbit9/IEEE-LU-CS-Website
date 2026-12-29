'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useRef } from 'react';

/**
 * The bar that stays at the top of the screen. It is dark glass over the dark parts of a page and
 * light glass over the rest (`data-over`, styled by `glass-bar` in theme.css). Every page opens
 * with a dark band, so that is how it starts, also without script.
 */
export function FloatingBar({ children }: { children: ReactNode }) {
  const barRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const bar = barRef.current;
      if (!bar) return;
      const box = bar.getBoundingClientRect();
      const middle = (box.top + box.bottom) / 2;
      // Bands as wide as the page, and the Events card of Home. Smaller dark things, such as a poster, do not count.
      const isDark = Array.from(
        document.querySelectorAll('.inverse-surface, .ember, [data-bar-dark]'),
      ).some((band) => {
        if (bar.contains(band)) return false;
        const { top, bottom, width } = band.getBoundingClientRect();
        return width >= box.width && top <= middle && bottom > middle;
      });
      bar.dataset.over = isDark ? 'dark' : 'page';
    };
    const queue = () => {
      frame ||= requestAnimationFrame(read);
    };
    queue();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, [pathname]);

  return (
    <div
      ref={barRef}
      data-over="dark"
      className="glass-bar pointer-events-auto flex items-center rounded-lg p-1.5 shadow-md lg:gap-lg"
    >
      {children}
    </div>
  );
}
