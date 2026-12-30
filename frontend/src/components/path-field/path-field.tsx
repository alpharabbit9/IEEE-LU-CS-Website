'use client';

import { RotateCcw } from 'lucide-react';
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { cn } from '@/lib/utils';
import { createPathField, type Readout } from './engine';
import { playEntrance } from './entrance';
import type { Method } from './search';

const METHODS: {
  value: Method;
  sign: string;
  label: string;
  about: string;
}[] = [
  {
    value: 'astar',
    sign: 'A*',
    label: 'A* search',
    about: 'A* search: heads for the target, so it checks fewer squares.',
  },
  {
    value: 'breadth',
    sign: 'BFS',
    label: 'Breadth-first search',
    about:
      'Breadth-first search: spreads out evenly until it finds the target.',
  },
];

const never = () => () => {};

/**
 * The hero as a working path search. `children` is the text and `action` the main button; both stand
 * on the grid. The line runs from the logo in the header to the pointer, and on the button it closes
 * the circuit (`data-connected` on the section). Without script only the text and button are there.
 * When the page is loaded, not when a link leads back to it, the hero makes an entrance (`data-enter`).
 */
export function PathField({
  children,
  action,
}: {
  children: ReactNode;
  action: ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roomRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<ReturnType<typeof createPathField>>(null);
  const [method, setMethod] = useState<Method>('astar');
  const [readout, setReadout] = useState<Readout | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  /** What the control under the pointer or with focus does. */
  const [about, setAbout] = useState<string | null>(null);
  const helpId = useId();
  /** True only while the page from the server is taken over, so on a load or a refresh. */
  const isLoad = useSyncExternalStore(
    never,
    () => false,
    () => true,
  );
  const [isEntering, setIsEntering] = useState(isLoad);

  useEffect(() => {
    if (!sectionRef.current || typeof ResizeObserver === 'undefined') return;
    const field = createPathField(
      canvasRef.current!,
      sectionRef.current,
      setReadout,
      setIsConnected,
    );
    fieldRef.current = field;
    return field.destroy;
  }, []);

  useEffect(() => {
    if (!isEntering || !fieldRef.current) return;
    return playEntrance(
      roomRef.current!,
      sectionRef.current!,
      fieldRef.current.grid,
      () => setIsEntering(false),
    );
  }, [isEntering]);

  const explain = (text: string) => ({
    onPointerEnter: () => setAbout(text),
    onPointerLeave: () => setAbout(null),
    onFocus: () => setAbout(text),
    onBlur: () => setAbout(null),
  });

  return (
    <section
      ref={sectionRef}
      data-connected={isConnected || undefined}
      data-enter={isEntering || undefined}
      className="group/field inverse-surface relative isolate flex flex-col lg:min-h-[min(calc(100svh-12.5rem),64rem)]"
    >
      <span
        aria-hidden
        data-path-stub
        className="enter-last pointer-events-none absolute bottom-full bg-primary-500"
      />
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="Path-finding grid"
        aria-describedby={helpId}
        className="absolute inset-0 -z-10 size-full cursor-crosshair touch-pan-y focus-visible:-outline-offset-4"
      />
      {isEntering && (
        <canvas
          ref={roomRef}
          aria-hidden
          className="pointer-events-none invisible absolute inset-x-0 top-0 -z-10 w-full"
        />
      )}
      <div className="pointer-events-none page-container grid flex-1 gap-lg pt-2xl lg:grid-cols-2 lg:items-center lg:gap-3xl lg:py-xl">
        {children}
        <div data-path-stage className="h-72 sm:h-96 lg:h-full lg:min-h-110" />
      </div>
      <div className="enter-last pointer-events-none page-container flex flex-wrap items-center justify-between gap-x-sm gap-y-xl pb-xl lg:flex-nowrap lg:justify-start lg:gap-x-lg">
        <div
          data-path-around
          data-path-controls
          role="group"
          aria-label="Search method"
          className="pointer-events-auto flex shrink-0 gap-sm"
        >
          {METHODS.map(({ value, sign, label, about }) => (
            <RoundButton
              key={value}
              aria-label={label}
              aria-pressed={method === value}
              share={readout && readout.checked[value] / readout.free}
              onClick={() => {
                setMethod(value);
                fieldRef.current?.setMethod(value);
              }}
              {...explain(about)}
            >
              {sign}
            </RoundButton>
          ))}
          <RoundButton
            aria-label="Reset walls"
            onClick={() => fieldRef.current?.reset()}
            {...explain('Reset walls: takes away what you drew.')}
          >
            <RotateCcw
              aria-hidden
              strokeWidth={1.5}
              className="size-5 transition-[rotate] duration-slow ease-out motion-safe:group-hover/round:-rotate-180"
            />
          </RoundButton>
        </div>
        <div
          data-path-around
          className="min-h-[3lh] content-center type-body max-lg:order-first max-lg:w-[calc(100%-var(--space-lg))] lg:max-w-136 lg:flex-1"
        >
          <p id={helpId} className="sr-only">
            The arrow keys move the target and Space puts a wall behind it.
          </p>
          <p aria-hidden className="text-pretty">
            {about ?? (
              <>
                <span className="pointer-coarse:hidden">
                  Drag on the grid to build a wall. The line finds the shortest
                  way around it.
                </span>
                <span className="hidden pointer-coarse:inline">
                  Drag sideways to build a wall. The line finds the shortest way
                  around it.
                </span>
              </>
            )}
          </p>
          <p className="min-h-[1lh] tabular-nums">
            {/* At rest beside the logo there is nothing to report. */}
            {readout &&
              readout.steps !== 0 &&
              (readout.steps === null
                ? `No way through. ${readout.checked[method]} squares checked.`
                : `${readout.steps} steps, found after checking ${readout.checked[method]} of ${readout.free} squares.`)}
          </p>
        </div>
        <div className="pointer-events-auto shrink-0 lg:ml-auto">{action}</div>
      </div>
    </section>
  );
}

/** A round control. Its ring fills with the share of the grid that method had to check. */
function RoundButton({
  share = null,
  children,
  ...props
}: ComponentProps<'button'> & { share?: number | null }) {
  return (
    <button
      type="button"
      className={cn(
        'group/round relative inline-flex size-11 items-center justify-center rounded-pill bg-surface-inverse type-body font-medium lg:size-16 lg:type-body-lg lg:font-medium',
        'transition-[background-color,color,scale] duration-base ease-out hover:bg-(--text-inverse) hover:text-on-primary motion-safe:active:scale-96',
        'aria-pressed:bg-(--text-inverse) aria-pressed:text-on-primary',
      )}
      {...props}
    >
      <svg
        aria-hidden
        viewBox="0 0 64 64"
        fill="none"
        strokeWidth={4}
        className="absolute inset-0 size-full -rotate-90"
      >
        <circle cx={32} cy={32} r={30} className="stroke-border-strong" />
        {share !== null && (
          <circle
            cx={32}
            cy={32}
            r={30}
            pathLength={1}
            strokeDasharray={`${share} 1`}
            className="stroke-primary-500 transition-[stroke-dasharray] duration-base ease-out"
          />
        )}
      </svg>
      {children}
    </button>
  );
}
