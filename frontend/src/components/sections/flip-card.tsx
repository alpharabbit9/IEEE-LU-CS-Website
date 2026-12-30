'use client';

import { Rotate3d } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';

/**
 * A card that turns over while the cursor is on it (`flip` in motion.css). A tap or the keyboard
 * turns it through the button that lies over the whole card. Both sides stay in the page for screen
 * readers.
 */
export function FlipCard({
  title,
  drawing,
  children,
}: {
  title: string;
  /** Stands above the title on the front. Decorative. */
  drawing: ReactNode;
  /** The back. */
  children: ReactNode;
}) {
  const [isTurned, setTurned] = useState(false);
  const id = useId();

  return (
    <div data-turned={isTurned || undefined} className="relative flip h-full">
      <div className="flip-sides grid h-full">
        <div className="relative flip-front flex min-h-72 flex-col items-center justify-center gap-lg rounded-2xl border border-border ember py-xl shadow-lg">
          <Rotate3d
            aria-hidden
            strokeWidth={1.5}
            className="absolute top-md right-md size-6 text-secondary pointer-fine:hidden"
          />
          <div aria-hidden className="w-full">
            {drawing}
          </div>
          <h3
            id={`${id}-title`}
            className="px-lg text-center type-h1 text-balance text-primary"
          >
            {title}
          </h3>
        </div>
        <div
          id={`${id}-back`}
          className="flip-back rounded-2xl border border-border bg-surface-raised p-lg shadow-md"
        >
          {children}
        </div>
      </div>
      <button
        type="button"
        aria-labelledby={`${id}-title`}
        aria-controls={`${id}-back`}
        aria-expanded={isTurned}
        onClick={({ nativeEvent }) => {
          // A mouse has turned the card already, just by being there.
          if ((nativeEvent as PointerEvent).pointerType === 'mouse') return;
          setTurned(!isTurned);
        }}
        className="absolute inset-0 cursor-default rounded-2xl"
      />
    </div>
  );
}
