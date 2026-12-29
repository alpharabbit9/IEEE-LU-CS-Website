'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { TEXT_LINK } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';

/** A mouse to follow, and no wish for less motion. */
const CAN_FOLLOW =
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

/** Without a graphics card the browser would draw every frame itself and hold up the whole page. */
function hasGraphicsCard() {
  const gl = document
    .createElement('canvas')
    .getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  // Chrome does not count its own stand-in as slow, so it is known by name.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(
    gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
  );
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|basic render/i.test(name);
}

/**
 * The robot beside "Who we are". A still picture first; where there is a mouse it becomes the live
 * 3D robot once it is nearly in view. Phones, reduced motion and computers without a graphics card
 * keep the picture. Its licence (CC BY 4.0) asks for the credit under it.
 */
export function Robot() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    if (!box.current || !window.matchMedia?.(CAN_FOLLOW).matches) return;
    let stop: (() => void) | undefined;
    let isGone = false;
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        if (!hasGraphicsCard()) return;
        try {
          const { startRobot } = await import('./robot-scene');
          if (isGone || !canvas.current) return;
          const end = await startRobot(canvas.current);
          if (isGone) return end();
          stop = end;
          setIsLive(true);
        } catch {
          // The still picture stays.
        }
      },
      { rootMargin: '400px' },
    );
    near.observe(box.current);
    return () => {
      isGone = true;
      near.disconnect();
      stop?.();
    };
  }, []);

  return (
    <figure className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised shadow-sm">
      <div
        ref={box}
        aria-hidden
        className="relative aspect-[2/1] w-full flex-1 overflow-hidden max-lg:pointer-fine:aspect-[5/4] lg:aspect-auto lg:min-h-96"
      >
        <Image
          src="/assets/robot/r4x.webp"
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className={cn(
            'origin-[50%_55%] scale-150 object-cover object-[50%_75%] pointer-fine:scale-100 transition-opacity duration-slow',
            isLive && 'opacity-0',
          )}
        />
        <canvas
          ref={canvas}
          className={cn(
            'absolute inset-0 transition-opacity duration-slow',
            !isLive && 'opacity-0',
          )}
        />
      </div>
      <figcaption className="px-lg pb-md type-small text-secondary">
        Robot:{' '}
        <a
          href="https://community.spline.design/file/a38eafa0-2fa5-4630-983f-6940475adf5e"
          className={TEXT_LINK}
        >
          R4X Bot
        </a>{' '}
        by Vlad, adapted,{' '}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          className={TEXT_LINK}
        >
          CC BY 4.0
        </a>
      </figcaption>
    </figure>
  );
}
