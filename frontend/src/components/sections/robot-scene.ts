import { Application } from '@splinetool/runtime';

const ASSETS = '/assets/robot';
/** Nearer than the scene's own camera, which was set for a whole screen. */
const CLOSE_UP = { y: -105, z: 640 };
/** How near the pointer may pull the robot to the edge of its box, as a share of the box. */
const EDGE = 0.14;

/**
 * The pointer anywhere on the page, handed to the canvas as if it were inside it. The player's own
 * page-wide mode would let the robot roll out of its box.
 */
function followPage(box: HTMLElement, canvas: HTMLCanvasElement) {
  const listeners = new AbortController();
  const within = (value: number, start: number, size: number) =>
    Math.min(Math.max(value, start + size * EDGE), start + size * (1 - EDGE));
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
          clientX: within(event.clientX, left, width),
          clientY: within(event.clientY, top, height),
        }),
      );
    },
    { capture: true, passive: true, signal: listeners.signal },
  );
  box.addEventListener(
    'pointermove',
    (event) => event.isTrusted && event.stopPropagation(),
    { capture: true, signal: listeners.signal },
  );
  return () => listeners.abort();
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
  const theme = new MutationObserver(() => paint(app));
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  const sight = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) app.play();
    else app.stop();
  });
  sight.observe(box);

  return () => {
    unfollow();
    resize.disconnect();
    theme.disconnect();
    sight.disconnect();
    app.dispose();
  };
}
