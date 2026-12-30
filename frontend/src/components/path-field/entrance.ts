/**
 * The entrance of the Home hero (design.md §8). CSS runs it (`hero-*` in styles/motion.css), and it
 * waits HOLD at the start for this script. All times are milliseconds after that wait.
 */
export const HOLD = 1500;
/** The camera moves back through the room. */
const BACK = 1050;
/** Then it goes for the far wall until its lines lie on the grid. */
const LAND = 1700;
/** The room is gone and the hero stands there. */
const GONE = 2050;

/** The far wall as a part of the hero, at the start and where the camera turns. */
const NEAR = 0.78;
const FAR = 0.28;
/** Squares of the grid between two lines of the room. */
const STEP = 4;

const part = (time: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));

/** How large the far wall is at a moment: 1 is as large as the hero. */
export function wallScale(time: number) {
  if (time < BACK) return NEAR + (FAR - NEAR) * (1 - (1 - time / BACK) ** 2);
  return FAR + (1 - FAR) * part(time, BACK, LAND) ** 3;
}

/**
 * Draws a room of grid lines behind the hero, up to the top of the page, and calls `onEnd` when the
 * whole entrance is over. Without running `hero-*` animations it ends at once.
 */
export function playEntrance(
  canvas: HTMLCanvasElement,
  section: HTMLElement,
  /** The grid of the hero: the room ends exactly on it. */
  measure: () => { cell: number; left: number },
  onEnd: () => void,
) {
  const animations = section
    .getAnimations({ subtree: true })
    .filter(
      (animation) =>
        animation instanceof CSSAnimation &&
        animation.animationName.startsWith('hero-'),
    );
  const context = canvas.getContext('2d');
  if (animations.length === 0 || !context) {
    onEnd();
    return () => {};
  }
  // No need to wait any longer.
  for (const animation of animations)
    if (Number(animation.currentTime) < HOLD) animation.currentTime = HOLD;

  const style = getComputedStyle(section);
  const orange = style.getPropertyValue('--primary-500').trim();
  const ground = style.getPropertyValue('--surface-inverse').trim();
  let frame = 0;
  let isOver = false;

  const draw = (time: number) => {
    const { cell, left } = measure();
    const box = section.getBoundingClientRect();
    /** The header above the hero belongs to the room. */
    const above = box.top + window.scrollY;
    const [width, height] = [box.width, box.height + above];
    const ratio = window.devicePixelRatio || 1;
    if (
      canvas.width !== Math.round(width * ratio) ||
      canvas.height !== Math.round(height * ratio)
    ) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.top = `${-above}px`;
      canvas.style.height = `${height}px`;
      // Not before it has its place, or the browser counts that as a shift of the page.
      canvas.style.visibility = 'visible';
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.fillStyle = ground;
    context.globalAlpha = 1 - part(time, LAND - 150, GONE);
    context.fillRect(0, above, width, height - above);
    if (cell === 0) return;

    const step = cell * STEP;
    const scale = wallScale(time);
    const [middleX, middleY] = [width / 2, height / 2];
    const project = (x: number, y: number, size: number) =>
      [middleX + (x - middleX) * size, middleY + (y - middleY) * size] as const;
    const line = (
      from: readonly [number, number],
      to: readonly [number, number],
    ) => {
      context.moveTo(...from);
      context.lineTo(...to);
    };
    const columns: number[] = [];
    for (let x = left + cell / 2; x < width; x += step) columns.push(x);
    const lines: number[] = [];
    const first = (above + cell / 2) % step;
    for (let y = first; y < height; y += step) lines.push(y);

    const shown = part(time, 0, 250) * (1 - part(time, LAND - 100, GONE));
    context.strokeStyle = orange;
    context.lineWidth = 1;

    // The four sides, from the far wall past the edges of the screen.
    if (scale < 1) {
      context.globalAlpha = shown * 0.4;
      context.beginPath();
      for (const x of columns)
        for (const y of [0, height])
          line(project(x, y, scale), project(x, y, 6));
      for (const y of lines)
        for (const x of [0, width])
          line(project(x, y, scale), project(x, y, 6));
      context.stroke();
      // Frames that come closer: one step of the room apart, so its sides are squares too.
      const depth = width / 2;
      for (let away = 0; ; away += step) {
        const distance = 1 / scale - away / depth;
        if (distance <= 0.2) break;
        const size = 1 / distance;
        if (size > 1.6) break;
        const [x, y] = project(0, 0, size);
        context.globalAlpha = shown * (away === 0 ? 0.9 : 0.45);
        context.strokeRect(x, y, width * size, height * size);
      }
    }

    // The far wall: dark at first, then it shows the grid.
    context.globalAlpha = shown * 0.55 * part(time, BACK - 450, BACK);
    context.beginPath();
    for (const x of columns)
      line(project(x, 0, scale), project(x, height, scale));
    for (const y of lines) line(project(0, y, scale), project(width, y, scale));
    context.stroke();
  };

  const tick = () => {
    const time = Number(animations[0].currentTime) - HOLD;
    if (time < GONE) {
      draw(time);
      frame = requestAnimationFrame(tick);
    } else context.clearRect(0, 0, canvas.width, canvas.height);
  };
  tick();

  const end = () => {
    if (!isOver) onEnd();
  };
  void Promise.allSettled(animations.map(({ finished }) => finished)).then(end);
  // Whoever starts to use the page does not have to wait.
  window.addEventListener('pointerdown', end);
  window.addEventListener('keydown', end);

  return () => {
    isOver = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('pointerdown', end);
    window.removeEventListener('keydown', end);
  };
}
