'use client';

import { useEffect, useRef } from 'react';

/** Milliseconds, taken from the recording the user chose as a model. */
const ENTER = 500;
const DRAG = 1300;
const HOLD = 250;
const PER_LETTER = 32;
const LEAVE = 700;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) =>
  value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2;

/**
 * A quote on a small card that makes itself the first time it is scrolled to: a named cursor comes
 * in, drags the card open like a frame in a drawing program, types the words and leaves. The server
 * sends the finished card, and it stays that way without scripts or with reduced motion. The card has
 * its full size all along, so nothing around it moves.
 */
export function DrawnQuote({
  text,
  by,
  delay = 0,
}: {
  text: string;
  /** The label on the cursor. */
  by: string;
  /** In milliseconds, so that two cards are not drawn in step. */
  delay?: number;
}) {
  const card = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLSpanElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const mark = useRef<SVGSVGElement>(null);
  const typed = useRef<HTMLSpanElement>(null);
  const rest = useRef<HTMLSpanElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    // Read once: in development React clears the refs before it runs the cleanup below.
    const box = card.current!;
    const surfaceEl = surface.current!;
    const frameEl = frame.current!;
    const markEl = mark.current!;
    const typedEl = typed.current!;
    const restEl = rest.current!;
    const cursorEl = cursor.current!;
    const typing = text.length * PER_LETTER;
    const opened = ENTER + DRAG + HOLD;
    const length = opened + typing + LEAVE;

    const type = (letters: number) => {
      typedEl.textContent = text.slice(0, letters);
      restEl.textContent = text.slice(letters);
    };
    const show = (time: number) => {
      const { offsetWidth: width, offsetHeight: height } = box;
      const drag = ease(clamp((time - ENTER) / DRAG));
      const settle = clamp((time - ENTER - DRAG) / HOLD);
      const leave = clamp((time - opened - typing) / LEAVE);

      frameEl.style.width = `${drag * 100}%`;
      frameEl.style.height = `${drag * 100}%`;
      frameEl.style.opacity = String(time < ENTER ? 0 : 1 - settle);
      surfaceEl.style.opacity = String(settle);
      markEl.style.opacity = String(clamp((drag - 0.4) / 0.3));
      type(Math.floor(clamp((time - opened) / typing) * text.length));

      let x = width * drag;
      let y = height * drag;
      if (time < ENTER) {
        const away = 1 - ease(clamp(time / ENTER));
        x = 72 * away;
        y = 48 * away;
      } else if (time >= opened) {
        const end = [...typedEl.getClientRects()].at(-1);
        if (end) {
          const origin = box.getBoundingClientRect();
          x = end.right - origin.left + 4 + 48 * leave;
          y = end.bottom - origin.top - 6 + 32 * leave;
        }
      }
      cursorEl.style.translate = `${x}px ${y}px`;
      cursorEl.style.opacity = String(Math.min(clamp(time / ENTER), 1 - leave));
    };
    const finish = () => {
      type(text.length);
      for (const element of [surfaceEl, frameEl, markEl, cursorEl]) {
        element.removeAttribute('style');
      }
    };

    let request = 0;
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        observer.disconnect();
        let start: number | null = null;
        const tick = (now: number) => {
          start ??= now + delay;
          const time = Math.max(0, now - start);
          if (time >= length) return finish();
          show(time);
          request = requestAnimationFrame(tick);
        };
        request = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    show(0);
    observer.observe(box);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(request);
      finish();
    };
  }, [text, delay]);

  return (
    <div ref={card} className="relative p-lg">
      <span
        ref={surface}
        aria-hidden
        className="absolute inset-0 rounded-xl border border-border bg-surface-raised shadow-md"
      />
      <span
        ref={frame}
        aria-hidden
        className="absolute top-0 left-0 border border-dashed border-primary-500 bg-primary-500/8 opacity-0"
      >
        {['top-0 left-0', 'top-0 left-full', 'top-full left-0'].map((at) => (
          <span
            key={at}
            className={`absolute size-2 -translate-1/2 border border-primary-500 bg-surface-raised ${at}`}
          />
        ))}
      </span>
      <blockquote className="relative flex flex-col gap-sm">
        <svg
          ref={mark}
          aria-hidden
          viewBox="0 0 32 24"
          className="h-6 w-8 fill-primary-500"
        >
          <path d="M14 1C6 2 1 7 1 15a7 7 0 1 0 7-7c1-2 3-4 6-5ZM31 1c-8 1-13 6-13 14a7 7 0 1 0 7-7c1-2 3-4 6-5Z" />
        </svg>
        <span className="sr-only">{text}</span>
        <span aria-hidden className="type-body text-primary">
          <span ref={typed} data-typed>
            {text}
          </span>
          <span ref={rest} className="opacity-0" />
        </span>
      </blockquote>
      <span
        ref={cursor}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 z-10 flex opacity-0"
      >
        <svg viewBox="0 0 16 16" className="size-4 fill-primary-500">
          <path d="M1 1l5 14 2.5-6.5L15 6Z" />
        </svg>
        <span className="mt-3 rounded-sm bg-primary-500 px-sm type-small whitespace-nowrap text-on-primary">
          {by}
        </span>
      </span>
    </div>
  );
}
