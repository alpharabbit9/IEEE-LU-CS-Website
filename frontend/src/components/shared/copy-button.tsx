'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const SHOWN_MS = 2500;
const ICON =
  'absolute inset-0 size-5 transition-[opacity,scale,filter] duration-slow ease-out';
const HIDDEN = 'opacity-0 motion-safe:scale-25 motion-safe:blur-xs';

/** Puts a text on the clipboard and says so, on the button and to screen readers. */
export function CopyButton({
  text,
  label,
  about,
}: {
  text: string;
  label: string;
  /** What is copied, for people who hear the button without its surroundings. */
  about: string;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  };

  return (
    <>
      <Button variant="secondary" onClick={copy}>
        <span aria-hidden className="relative size-5">
          <Copy
            strokeWidth={1.5}
            className={cn(ICON, state === 'copied' && HIDDEN)}
          />
          <Check
            strokeWidth={1.5}
            className={cn(ICON, state !== 'copied' && HIDDEN)}
          />
        </span>
        {state === 'copied' ? 'Copied' : label}
        <span className="sr-only">: {about}</span>
      </Button>
      <span role="status" className="sr-only">
        {state === 'copied' && 'Copied'}
      </span>
      {state === 'failed' && (
        <span role="alert" className="type-small text-danger-500">
          Your browser did not allow it. Mark the text and copy it.
        </span>
      )}
    </>
  );
}
