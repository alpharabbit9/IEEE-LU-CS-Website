'use client';

import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { MotionScope } from '@/components/shared/motion-scope';

/** A line that fills as it is scrolled through the screen; simply full under reduced motion. */
export function ScrollLine() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.95', 'start 0.35'],
  });
  const scaleX = useTransform(scrollYProgress, (value) =>
    reduced ? 1 : value,
  );

  return (
    <div ref={ref} aria-hidden className="relative h-1 bg-border">
      <MotionScope>
        <m.div
          style={{ scaleX }}
          className="absolute inset-0 origin-left bg-primary-500"
        />
      </MotionScope>
    </div>
  );
}
