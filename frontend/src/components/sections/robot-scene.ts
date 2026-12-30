import { Application } from '@splinetool/runtime';

const ASSETS = '/assets/robot';
/** Nearer than the scene's own camera, which was set for a whole screen. */
const CLOSE_UP = { y: -105, z: 640 };
/** How near the pointer may pull the robot to the edges of its box, as a share of the box. */
const EDGE = { x: 0.22, y: 0.14 };

/**
 * The pointer anywhere on the page, handed to the canvas as if it were inside it. The player's own
 * page-wide mode would let the robot roll out of its box.
 */
function followPage(box: HTMLElement, canvas: HTMLCanvasElement) {
  const listeners = new AbortController();
  const within = (value: number, start: number, size: number, edge: number) =>
    Math.min(Math.max(value, start + size * edge), start + size * (1 - edge));
  window.addEventListener(
    'pointermove',
    (event) => {
      // The one sent below comes past here as well.
      if (!event.isTrusted) return;
      const { left, top, width, height } = box.getBoundingClientRect();
      canvas.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: event.pointerId,
          pointerType: event.pointerType,
          isPrimary: event.isPrimary,
          clientX: within(event.clientX, left, width, EDGE.x),
          clientY: within(event.clientY, top, height, EDGE.y),
        }),
      );
    },
    { capture: true, passive: true, signal: listeners.signal },
  );
  // The real pointer is kept from the canvas. Above all it must not learn that the pointer left: from
  // then on the player ignores everything until the pointer is back inside.
  for (const type of [
    'pointermove',
    'pointerout',
    'pointerleave',
    'mouseout',
    'mouseleave',
  ])
    box.addEventListener(
      type,
      (event) => event.isTrusted && event.stopPropagation(),
      { capture: true, signal: listeners.signal },
    );
  return () => listeners.abort();
}

/**
 * Tells when the card changes its colour, for whatever reason: the theme button, the system's theme
 * or new styles while developing. The colour goes over in one step that the browser reports.
 */
function onNewColour(box: HTMLElement, callback: () => void) {
  box.style.backgroundColor = 'var(--surface-raised)';
  box.style.transition = 'background-color 1ms';
  const listener = (event: TransitionEvent) => {
    if (event.target === box) callback();
  };
  box.addEventListener('transitionend', listener);
  return () => box.removeEventListener('transitionend', listener);
}

/** The room takes the colour of its card, so the robot stands on the card and not in a grey box. */
function paint(app: Application) {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  app.setBackgroundColor(token('--surface-raised'));
  for (const object of app.getAllObjects()) {
    if (object.name === 'Floor') object.color = token('--robot-floor');
    if (object.name === 'Text') object.color = token('--text-primary');
  }
}

/**
 * Starts the 3D robot of "Who we are" on a canvas. It follows the pointer over the whole page and
 * rests while it is out of sight. Loaded on demand: the player is far larger than the page.
 */
export async function startRobot(canvas: HTMLCanvasElement) {
  const box = canvas.parentElement!;
  const app = new Application(canvas, {
    renderer: 'webgl',
    wasmPath: `${ASSETS}/`,
    htmlContentMode: 'none',
  });
  await app.load(`${ASSETS}/r4x.splinecode`);
  // The board advertises the contest the scene was made for; the target is a second cursor.
  for (const name of ['Board', 'Cursor Target']) {
    const object = app.findObjectByName(name);
    if (object) object.visible = false;
  }
  const camera = app.findObjectByName('Camera');

  const fit = () => {
    const { clientWidth: width, clientHeight: height } = box;
    app.setSize(width, height);
    if (!camera) return;
    // A box taller than wide needs more distance, or the robot fills it from side to side.
    const back = Math.max(1, (1.2 * height) / width);
    camera.position.y = CLOSE_UP.y;
    camera.position.z = CLOSE_UP.z * back;
  };
  fit();
  paint(app);
  // Its first pictures still show the grey room; nobody should see those.
  for (let frame = 0; frame < 5; frame++) {
    app.requestRender();
    await new Promise(requestAnimationFrame);
  }

  const unfollow = followPage(box, canvas);
  const resize = new ResizeObserver(fit);
  resize.observe(box);
  const unwatch = onNewColour(box, () => paint(app));
  const sight = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) app.play();
    else app.stop();
  });
  sight.observe(box);

  return () => {
    unfollow();
    resize.disconnect();
    unwatch();
    sight.disconnect();
    app.dispose();
  };
}
