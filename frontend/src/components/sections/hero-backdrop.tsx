'use client';

import {
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useEffect, useRef } from 'react';
import { MotionScope } from '@/components/shared/motion-scope';
import { NetworkMotif } from '@/components/shared/network-motif';

const SPRING = { stiffness: 60, damping: 20 };

/**
 * The Home hero's drawing (HOME-02). It leans a few pixels away from the pointer, two layers by
 * different amounts, which gives it depth. Mouse only, and still under reduced motion.
 */
export function HeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  /** Pointer position inside the hero, from -1 to 1. */
  const pointerX = useSpring(useMotionValue(0), SPRING);
  const pointerY = useSpring(useMotionValue(0), SPRING);
  const nearX = useTransform(pointerX, (value) => value * -18);
  const nearY = useTransform(pointerY, (value) => value * -12);
  const farX = useTransform(pointerX, (value) => value * 10);
  const farY = useTransform(pointerY, (value) => value * 8);

  useEffect(() => {
    const hero = ref.current?.parentElement;
    if (!hero || reduced) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = hero.getBoundingClientRect();
      pointerX.set(((event.clientX - box.left) / box.width) * 2 - 1);
      pointerY.set(((event.clientY - box.top) / box.height) * 2 - 1);
    };
    const onLeave = () => {
      pointerX.set(0);
      pointerY.set(0);
    };
    hero.addEventListener('pointermove', onMove);
    hero.addEventListener('pointerleave', onLeave);
    return () => {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced, pointerX, pointerY]);

  return (
    <div
      ref={ref}
      aria-hidden
      className="absolute inset-0 -z-10 mask-l-from-20% mask-l-to-100% opacity-50 lg:opacity-100"
    >
      <MotionScope>
        <m.div
          style={{ x: farX, y: farY }}
          className="absolute -inset-6 opacity-30"
        >
          <NetworkMotif name="mesh" still />
        </m.div>
        <m.div style={{ x: nearX, y: nearY }} className="absolute -inset-6">
          <NetworkMotif name="home" />
        </m.div>
      </MotionScope>
    </div>
  );
}
