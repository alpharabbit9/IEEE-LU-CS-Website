'use client';

import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';

interface RevealProps {
  children: ReactNode;
  as?: 'div' | 'li' | 'section';
  /** Position in a group; each step waits a little longer (motion.css). */
  index?: number;
  className?: string;
}

const isAboveFold = ({ top }: DOMRectReadOnly) => top < window.innerHeight;

/**
 * Raises its content into place the first time it is scrolled to (design.md §8). The server sends
 * the content visible; only what is still below the screen after hydration is hidden, so nothing
 * depends on JavaScript, nothing above the fold flickers, and reduced motion is a no-op (motion.css).
 */
export function Reveal({
  children,
  as: Tag = 'div',
  index = 0,
  className,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    // The first call tells where the element is. Measuring it here instead would make the browser
    // lay out the page again for every element that the one before has just hidden.
    const observer = new IntersectionObserver(
      ([{ isIntersecting, boundingClientRect }]) => {
        const isHidden = element.dataset.reveal === 'hidden';
        if (isHidden ? isIntersecting : isAboveFold(boundingClientRect)) {
          if (isHidden) element.dataset.reveal = 'shown';
          observer.disconnect();
        } else {
          element.dataset.reveal = 'hidden';
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.reveal;
    };
  }, []);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      style={{ '--reveal-index': index } as CSSProperties}
      className={className}
    >
      {children}
    </Tag>
  );
}
