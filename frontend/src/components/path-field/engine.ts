import { findPath, type Method, type SearchResult } from './search';

export interface Readout {
  /** Cells each method looked at on its way to the same target. */
  checked: Record<Method, number>;
  /** Cells that are free to enter. */
  free: number;
  /** Null when there is no way through. */
  steps: number | null;
}

const FREE = 0;
const WALL = 1;
/** Text and buttons stand here: nothing is drawn, and the path goes around them. */
const TEXT = 2;
/** "IEEE": a wall nobody can remove, which lights up when the circuit is closed. */
const LAMP = 3;

const CS = [
  '.####..####',
  '#.....#....',
  '#.....#....',
  '#......###.',
  '#.........#',
  '#.........#',
  '.####.####.',
];
/** Every cell of CS is this many cells of the field, every cell of IEEE one. */
const CS_SIZE = 2;
const IEEE = [
  '###.####.####.####',
  '.#..#....#....#...',
  '.#..###..###..###.',
  '.#..#....#....#...',
  '###.####.####.####',
];
/** Free rows between the two, wide enough for the path. */
const GAP = 3;
/** Where the round emblem ends in the logo, as parts of its width and height. */
const EMBLEM = { x: 0.187, bottom: 0.8 };

/** How many of the last cells under the pointer shape the line: about the height of the section. */
const TRAIL = 40;

const FLOOD_MS = 1100;
const PATH_MS = 600;
/** From the logo to the button, when the visitor points at it. */
const WIRE_MS = 450;
const LIGHT_MS = 250;
/** Back to the logo, when the pointer leaves the section. */
const RETRACT_MS = 350;
/** The current is seen running for this long, then the wire rests (WCAG 2.2.2: under 5 seconds). */
const CURRENT_MS = 4000;

/**
 * A grid that fills its section and always shows the shortest way from the logo in the header to a
 * target. The target rests at the logo and follows the pointer over the section. On the main button
 * and on the controls (`[data-path-controls]`) the target is the button, and the circuit is closed. Dragging draws or removes walls while
 * the path leads to the button; a wall that would cut the button off is not drawn. Marked elements are read from the page:
 * `[data-path-source]` is the logo, `[data-path-end]` the button, `[data-path-around]` is what the
 * path leaves alone, `[data-path-stage]` is where the letters go, `[data-path-stub]` is the piece of
 * the line that stands above the section.
 */
export function createPathField(
  canvas: HTMLCanvasElement,
  section: HTMLElement,
  onChange: (readout: Readout) => void,
  onConnect: (isConnected: boolean) => void,
) {
  const context = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Without a pointer that hovers, the circuit closes by itself.
  const canHover = window.matchMedia('(hover: hover)').matches;
  const style = getComputedStyle(section);
  const colour = (name: string) => style.getPropertyValue(name).trim();
  const button = section.querySelector<HTMLElement>('[data-path-end]');
  const leads = [
    button,
    section.querySelector<HTMLElement>('[data-path-controls]'),
  ].filter((element) => element !== null);

  let cell = 0;
  /** The columns are shifted so that one of them runs down from the middle of the emblem. */
  let left = 0;
  let cols = 0;
  let rows = 0;
  let blocked = new Uint8Array();
  let start = 0;
  let home = 0;
  let goal = 0;
  /** The cell beside the button. */
  let terminal = -1;
  let buttonEdge = { x: 0, y: 0 };
  /**
   * The pointer or the focus is on the button, or on the controls that show the way to it. Either may be
   * there before this script is.
   */
  let isOnButton = leads.some((element) =>
    element.matches(':hover, :focus-within'),
  );
  /** Set while a wall is being drawn (WALL) or removed (FREE). */
  let brush: number | null = null;
  /** The last cells under the pointer. Of all shortest ways the line takes the one closest to them. */
  let trail: number[] = [];
  /** The end of the line while it runs back to the logo. */
  let tip: number | null = null;
  let method: Method = 'astar';
  let result: SearchResult = { checked: [], path: [] };
  let frame = 0;

  const at = (x: number, y: number) => y * cols + x;
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < cols && y < rows;

  const isClosed = () =>
    goal === terminal &&
    brush === null &&
    (isOnButton || !canHover) &&
    result.path.length > 0;

  function draw(checkedPart = 1, pathPart = 1, light = 0, current = -1) {
    if (!context) return;
    const scale = window.devicePixelRatio || 1;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.translate(left, 0);
    const orange = colour('--primary-500');
    const ink = colour('--text-inverse');
    const square = (index: number, inset: number) =>
      context.fillRect(
        (index % cols) * cell + inset,
        Math.floor(index / cols) * cell + inset,
        cell - inset * 2,
        cell - inset * 2,
      );
    const all = (kind: number, inset: number) => {
      for (let index = 0; index < blocked.length; index += 1) {
        if (blocked[index] === kind) square(index, inset);
      }
    };

    context.fillStyle = colour('--border-strong');
    context.globalAlpha = 0.45;
    all(FREE, cell / 2 - 1);
    context.fillStyle = orange;
    context.globalAlpha = 0.2;
    const shown = Math.round(result.checked.length * checkedPart);
    for (let i = 0; i < shown; i += 1) square(result.checked[i], 1);

    context.globalAlpha = 1;
    context.fillStyle = ink;
    all(WALL, 1);
    all(LAMP, 1);
    if (light > 0) {
      context.globalAlpha = light;
      context.fillStyle = orange;
      context.shadowColor = orange;
      context.shadowBlur = cell * scale;
      all(LAMP, 1);
      context.shadowBlur = 0;
      context.globalAlpha = 1;
    }

    const { path } = result;
    const length = Math.ceil(path.length * pathPart);
    if (length > 0) {
      context.strokeStyle = orange;
      context.lineWidth = cell / 3;
      context.lineJoin = 'miter';
      context.beginPath();
      context.moveTo(((start % cols) + 0.5) * cell, 0);
      for (let i = 0; i < length; i += 1) {
        context.lineTo(
          ((path[i] % cols) + 0.5) * cell,
          (Math.floor(path[i] / cols) + 0.5) * cell,
        );
      }
      if (isClosed() && length === path.length) {
        context.lineTo(buttonEdge.x, buttonEdge.y);
      }
      context.stroke();
      if (current >= 0) {
        context.strokeStyle = ink;
        context.lineWidth = cell / 6;
        context.setLineDash([cell, cell * 7]);
        context.lineDashOffset = -current * cell * 0.03;
        context.stroke();
        context.setLineDash([]);
      }
    }
    if (!isClosed()) {
      const node = tip ?? goal;
      context.fillStyle = orange;
      square(node, 0);
      context.fillStyle = colour('--text-on-primary');
      square(node, cell / 3);
    }
  }

  function solve(floodMs = 0, pathMs = 0) {
    cancelAnimationFrame(frame);
    tip = null;
    const grid = { cols, rows, blocked };
    const results = {
      astar: findPath(grid, start, goal, 'astar', trail),
      breadth: findPath(grid, start, goal, 'breadth', trail),
    };
    result = results[method];
    let free = 0;
    for (const value of blocked) if (value === FREE) free += 1;
    onChange({
      checked: {
        astar: results.astar.checked.length,
        breadth: results.breadth.checked.length,
      },
      free,
      steps: result.path.length > 0 ? result.path.length - 1 : null,
    });
    const closes = isClosed();
    if (reduced.matches) {
      draw(1, 1, closes ? 1 : 0);
      onConnect(closes);
      return;
    }
    const wired = floodMs + pathMs;
    if (wired === 0 && !closes) {
      draw();
      onConnect(false);
      return;
    }
    const end = closes ? wired + CURRENT_MS : wired;
    const part = (time: number, length: number) =>
      length === 0 ? 1 : Math.min(1, Math.max(0, time / length));
    let begun: number | null = null;
    let isOn = false;
    onConnect(false);
    const tick = (now: number) => {
      begun ??= now;
      const time = now - begun;
      const isWired = closes && time >= wired;
      if (isWired && !isOn) {
        isOn = true;
        onConnect(true);
      }
      draw(
        part(time, floodMs),
        part(time - floodMs, pathMs),
        isWired ? part(time - wired, LIGHT_MS) : 0,
        isWired && time < end ? time - wired : -1,
      );
      if (time < end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  /** The line runs back to its rest. */
  function retract() {
    const { path } = result;
    trail = [];
    if (goal === home) return;
    goal = home;
    if (reduced.matches || path.length < 2 || home !== start) {
      solve();
      return;
    }
    cancelAnimationFrame(frame);
    onConnect(false);
    let begun: number | null = null;
    const tick = (now: number) => {
      begun ??= now;
      const part = 1 - (now - begun) / RETRACT_MS;
      if (part <= 0) {
        solve();
        return;
      }
      const length = Math.ceil(path.length * part);
      result = { checked: [], path: path.slice(0, length) };
      tip = path[length - 1];
      draw();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  /**
   * Measures the section and its text again, and puts the first walls back. False when there is no room
   * for a grid.
   */
  function layout(): boolean {
    const box = section.getBoundingClientRect();
    if (box.width >= 1536 && box.height >= 760) cell = 24;
    else if (box.width >= 1024) cell = 20;
    else cell = box.width >= 640 ? 16 : 12;

    const logo = document
      .querySelector('[data-path-source]')
      ?.getBoundingClientRect();
    const sourceX = logo ? logo.left - box.left + logo.width * EMBLEM.x : cell;
    const column = Math.max(0, Math.floor(sourceX / cell - 0.5));
    left = sourceX - (column + 0.5) * cell;
    cols = Math.floor((box.width - left) / cell);
    rows = Math.floor(box.height / cell);
    if (column >= cols || rows < 1) return false;
    blocked = new Uint8Array(cols * rows);
    start = column;
    const stub = section.querySelector<HTMLElement>('[data-path-stub]');
    if (stub) {
      stub.style.left = `${sourceX - cell / 6}px`;
      stub.style.width = `${cell / 3}px`;
      stub.style.height = logo
        ? `${Math.max(0, box.top - logo.top - logo.height * EMBLEM.bottom)}px`
        : '0';
    }

    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(box.width * scale);
    canvas.height = Math.round(box.height * scale);

    const relative = (rect: DOMRect) => ({
      from: rect.left - box.left - left,
      to: rect.right - box.left - left,
      top: rect.top - box.top,
      bottom: rect.bottom - box.top,
    });
    const place = (element: Element) =>
      relative(element.getBoundingClientRect());
    /** Text line by line, so the path can use the room beside a short one. */
    const lines = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const found: ReturnType<typeof relative>[] = [];
      for (const rect of range.getClientRects()) {
        const next = relative(rect);
        const line = found.at(-1);
        if (line && Math.abs(line.top - next.top) < 2) {
          line.from = Math.min(line.from, next.from);
          line.to = Math.max(line.to, next.to);
        } else found.push(next);
      }
      return found;
    };
    const gap = cell / 4;
    for (const element of section.querySelectorAll('[data-path-around]')) {
      const areas =
        element.getAttribute('data-path-around') === 'text'
          ? lines(element)
          : [place(element)];
      for (const { from, to, top, bottom } of areas) {
        const lastX = Math.min(cols - 1, Math.floor((to + gap) / cell));
        const lastY = Math.min(rows - 1, Math.floor((bottom + gap) / cell));
        const firstX = Math.max(0, Math.floor((from - gap) / cell));
        const firstY = Math.max(0, Math.floor((top - gap) / cell));
        for (let y = firstY; y <= lastY; y += 1)
          blocked.fill(TEXT, at(firstX, y), at(lastX, y) + 1);
      }
    }
    // On a phone the text is as wide as the page: one column always stays open beside it.
    for (let y = 0; y < rows; y += 1) blocked[at(cols - 1, y)] = FREE;

    blocked[start] = FREE;

    terminal = -1;
    if (button) {
      const { from, to, top, bottom } = place(button);
      const middle = Math.floor((top + bottom) / 2 / cell);
      const centre = Math.floor((from + to) / 2 / cell);
      // Into its left side, or from above where something stands too close to it.
      const sides = [
        {
          x: Math.floor((from - gap) / cell) - 1,
          y: middle,
          edge: { x: from + 1, y: (middle + 0.5) * cell },
        },
        {
          x: centre,
          y: Math.floor((top - gap) / cell) - 1,
          edge: { x: (centre + 0.5) * cell, y: top + 1 },
        },
      ];
      for (const { x, y, edge } of sides) {
        if (!inside(x, y) || blocked[at(x, y)] !== FREE) continue;
        const grid = { cols, rows, blocked };
        if (findPath(grid, start, at(x, y), 'astar').path.length === 0)
          continue;
        terminal = at(x, y);
        buttonEdge = edge;
        break;
      }
    }

    const write = (
      lines: string[],
      size: number,
      firstX: number,
      firstY: number,
      kind: number,
    ) =>
      lines.forEach((line, row) => {
        for (let i = 0; i < line.length * size; i += 1) {
          if (line[Math.floor(i / size)] !== '#') continue;
          for (let j = 0; j < size; j += 1) {
            const [x, y] = [firstX + i, firstY + row * size + j];
            if (inside(x, y) && blocked[at(x, y)] === FREE)
              blocked[at(x, y)] = kind;
          }
        }
      });
    const stage = section.querySelector('[data-path-stage]');
    const area = stage ? place(stage) : { from: 0, to: 0, top: 0, bottom: 0 };
    const width = CS[0].length * CS_SIZE;
    const height = IEEE.length + GAP + CS.length * CS_SIZE;
    const firstX = Math.round((area.from + area.to) / 2 / cell - width / 2);
    const firstY = Math.round((area.top + area.bottom) / 2 / cell - height / 2);
    const csY = firstY + IEEE.length + GAP;
    write(IEEE, 1, firstX + (width - IEEE[0].length) / 2, firstY, LAMP);
    write(CS, CS_SIZE, firstX, csY, WALL);
    if (terminal !== -1) blocked[terminal] = FREE;
    home = !canHover && terminal !== -1 ? terminal : start;
    trail = [];
    goal = isOnButton && terminal !== -1 ? terminal : home;
    return true;
  }

  const cellOf = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: Math.floor((event.clientX - box.left - left) / cell),
      y: Math.floor((event.clientY - box.top) / cell),
    };
  };
  /** Remembers the way of the pointer, with the cells a quick move jumped over. */
  const follow = (index: number) => {
    const from = trail.at(-1) ?? index;
    const [fromX, fromY] = [from % cols, Math.floor(from / cols)];
    const [x, y] = [(index % cols) - fromX, Math.floor(index / cols) - fromY];
    const count = Math.max(Math.abs(x), Math.abs(y));
    if (trail.length === 0) trail = [index];
    for (let i = 1; i <= count; i += 1)
      trail.push(
        at(
          Math.round(fromX + (x * i) / count),
          Math.round(fromY + (y * i) / count),
        ),
      );
    trail = trail.slice(-TRAIL);
  };
  const aim = (index: number, pathMs = 0) => {
    if (index === goal || blocked[index] !== FREE) return;
    goal = index;
    solve(0, pathMs);
  };
  const connect = () => {
    if (terminal === -1 || isOnButton) return;
    isOnButton = true;
    goal = terminal;
    solve(0, WIRE_MS);
  };
  const disconnect = () => {
    if (!isOnButton) return;
    isOnButton = false;
    solve();
  };
  const onBlur = (event: FocusEvent) => {
    const next = event.relatedTarget as Node | null;
    if (!isOnButton || leads.some((element) => element.contains(next))) return;
    disconnect();
    retract();
  };
  /** Draws or removes one cell of wall. The way to the button always stays open. */
  const put = (index: number, kind: number) => {
    if (index === start || index === goal) return;
    if (blocked[index] !== FREE && blocked[index] !== WALL) return;
    const before = blocked[index];
    blocked[index] = kind;
    if (kind === FREE || before === kind || terminal === -1) return;
    const grid = { cols, rows, blocked };
    if (findPath(grid, start, terminal, 'astar').path.length === 0)
      blocked[index] = before;
  };

  let last = { x: 0, y: 0 };
  let hasMoved = false;

  const paint = (to: { x: number; y: number }) => {
    // Every cell on the way, so a quick stroke leaves no holes.
    const count = Math.max(Math.abs(to.x - last.x), Math.abs(to.y - last.y), 1);
    for (let i = 0; i <= count; i += 1) {
      const x = Math.round(last.x + ((to.x - last.x) * i) / count);
      const y = Math.round(last.y + ((to.y - last.y) * i) / count);
      if (inside(x, y)) put(at(x, y), brush!);
    }
    last = to;
    solve();
  };
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    last = cellOf(event);
    if (!inside(last.x, last.y)) return;
    canvas.setPointerCapture(event.pointerId);
    hasMoved = false;
    brush = blocked[at(last.x, last.y)] === WALL ? FREE : WALL;
    if (event.pointerType !== 'touch') {
      // The path leads to the button meanwhile, so the visitor sees it give way to the wall.
      if (terminal !== -1) goal = terminal;
      paint(last);
    }
  };
  const onMove = (event: PointerEvent) => {
    const to = cellOf(event);
    if (brush === null) {
      if (event.pointerType !== 'touch' && inside(to.x, to.y)) {
        follow(at(to.x, to.y));
        aim(at(to.x, to.y));
      }
    } else if (to.x !== last.x || to.y !== last.y) {
      hasMoved = true;
      if (terminal !== -1) goal = terminal;
      paint(to);
    }
  };
  const onUp = (event: PointerEvent) => {
    if (brush === null) return;
    brush = null;
    const { x, y } = cellOf(event);
    if (event.pointerType !== 'touch') {
      if (!inside(x, y)) retract();
    } else if (hasMoved) solve(0, WIRE_MS);
    else aim(at(last.x, last.y));
  };
  const onCancel = () => {
    brush = null;
    solve();
  };
  const onLeave = (event: PointerEvent) => {
    if (brush === null && event.pointerType !== 'touch') retract();
  };
  const onKey = (event: KeyboardEvent) => {
    const step = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    const [x, y] = [goal % cols, Math.floor(goal / cols)];
    if (step) {
      event.preventDefault();
      last = { x, y };
      const [nextX, nextY] = [x + step[0], y + step[1]];
      if (inside(nextX, nextY)) aim(at(nextX, nextY));
    } else if (event.key === ' ') {
      // A wall where the target just was.
      event.preventDefault();
      const index = at(last.x, last.y);
      if (!inside(last.x, last.y)) return;
      put(index, blocked[index] === WALL ? FREE : WALL);
      solve();
    }
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  section.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('keydown', onKey);
  for (const element of leads) {
    element.addEventListener('pointerenter', connect);
    element.addEventListener('pointerleave', disconnect);
    element.addEventListener('focusin', connect);
    element.addEventListener('focusout', onBlur);
  }

  // The first call comes at once. Later ones follow the window and the font that changes the text.
  let isFirst = true;
  const observer = new ResizeObserver(() => {
    if (!layout()) return;
    if (isFirst) solve(FLOOD_MS, PATH_MS);
    else solve();
    isFirst = false;
  });
  observer.observe(section);
  for (const element of section.querySelectorAll('[data-path-around="text"]'))
    observer.observe(element);

  return {
    /** The size of a square and how far the first column is shifted; 0 before the first measure. */
    grid: () => ({ cell, left }),
    setMethod(next: Method) {
      method = next;
      // Both methods show their way to the button, not to where the pointer last was.
      if (terminal !== -1) goal = terminal;
      solve(FLOOD_MS, PATH_MS);
    },
    reset() {
      if (layout()) solve(FLOOD_MS, PATH_MS);
    },
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onCancel);
      section.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('keydown', onKey);
      for (const element of leads) {
        element.removeEventListener('pointerenter', connect);
        element.removeEventListener('pointerleave', disconnect);
        element.removeEventListener('focusin', connect);
        element.removeEventListener('focusout', onBlur);
      }
    },
  };
}
