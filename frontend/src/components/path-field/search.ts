export type Method = 'astar' | 'breadth';

export interface Grid {
  cols: number;
  rows: number;
  /** One per cell; anything but 0 cannot be entered. */
  blocked: Uint8Array;
}

export interface SearchResult {
  /** The cells looked at, in the order they were. */
  checked: number[];
  /** From start to goal, both included; empty when there is no way through. */
  path: number[];
}

/** A corner costs as much as walking this many cells beside the trail, one cell away from it. */
const TURN = 12;

const neighbours = ({ cols, rows }: Grid, cell: number) => {
  const x = cell % cols;
  const y = Math.floor(cell / cols);
  const found: number[] = [];
  if (x + 1 < cols) found.push(cell + 1);
  if (y + 1 < rows) found.push(cell + cols);
  if (x > 0) found.push(cell - 1);
  if (y > 0) found.push(cell - cols);
  return found;
};

/** Steps from the nearest of `from` to every cell, -1 where there is no way, and the order of reach. */
function spread(grid: Grid, from: number[], goesThroughWalls: boolean) {
  const steps = new Int32Array(grid.cols * grid.rows).fill(-1);
  const order: number[] = [];
  for (const cell of from) {
    if (steps[cell] === 0) continue;
    steps[cell] = 0;
    order.push(cell);
  }
  // The list grows while it is read.
  for (const cell of order) {
    for (const next of neighbours(grid, cell)) {
      if (steps[next] !== -1) continue;
      if (grid.blocked[next] && !goesThroughWalls) continue;
      steps[next] = steps[cell] + 1;
      order.push(next);
    }
  }
  return { steps, order };
}

/**
 * On an open grid many ways are equally short. This is the one of them that stays closest to the
 * trail and has few corners; empty when there is no way.
 */
function chooseWay(grid: Grid, start: number, goal: number, trail: number[]) {
  const { steps, order } = spread(grid, [start], false);
  if (steps[goal] === -1) return [];
  const away = spread(grid, trail, true).steps;
  // One state per cell and direction of arrival: right, down, left, up.
  const moves = [1, grid.cols, -1, -grid.cols];
  const cost = new Float64Array(steps.length * 4).fill(Infinity);
  const from = new Int32Array(steps.length * 4).fill(-1);
  for (const cell of order) {
    if (steps[cell] >= steps[goal]) break;
    for (const next of neighbours(grid, cell)) {
      if (steps[next] !== steps[cell] + 1) continue;
      const direction = moves.indexOf(next - cell);
      const state = next * 4 + direction;
      for (let before = 0; before < 4; before += 1) {
        const soFar = cell === start ? 0 : cost[cell * 4 + before];
        const turn = cell === start || before === direction ? 0 : TURN;
        const total = soFar + turn + away[next];
        if (total >= cost[state]) continue;
        cost[state] = total;
        from[state] = cell * 4 + before;
      }
    }
  }
  let state = goal * 4;
  for (let i = 1; i < 4; i += 1)
    if (cost[goal * 4 + i] < cost[state]) state = goal * 4 + i;
  const path = [goal];
  while (path.at(-1) !== start) {
    state = from[state];
    path.push(state >> 2);
  }
  return path.reverse();
}

/**
 * The shortest way between two cells, up, down, left and right. Both methods find one of the same
 * length; A* leans towards the goal, so it looks at fewer cells on the way. Where several ways are
 * equally short, the one closest to `trail` (cells the pointer passed) is tried first.
 */
export function findPath(
  grid: Grid,
  start: number,
  goal: number,
  method: Method,
  trail: number[] = [],
): SearchResult {
  const { cols, rows, blocked } = grid;
  const goalX = goal % cols;
  const goalY = Math.floor(goal / cols);
  const estimate = (cell: number) =>
    method === 'astar'
      ? Math.abs((cell % cols) - goalX) +
        Math.abs(Math.floor(cell / cols) - goalY)
      : 0;
  const path = chooseWay(grid, start, goal, trail);
  const isOnWay = new Set(path);

  const steps = new Int32Array(cols * rows).fill(-1);
  const done = new Uint8Array(cols * rows);
  // One bucket per total length. Every step costs 1, so no heap is needed.
  const buckets: { first: number[]; rest: number[] }[] = [];
  const add = (cell: number) => {
    const bucket = (buckets[steps[cell] + estimate(cell)] ??= {
      first: [],
      rest: [],
    });
    (isOnWay.has(cell) ? bucket.first : bucket.rest).push(cell);
  };
  const checked: number[] = [];
  steps[start] = 0;
  add(start);

  for (let total = 0; total < buckets.length && !done[goal]; total += 1) {
    const bucket = buckets[total];
    if (!bucket) continue;
    // The bucket may still grow while it is read.
    while (!done[goal]) {
      const cell = bucket.first.pop() ?? bucket.rest.pop();
      if (cell === undefined) break;
      if (done[cell]) continue;
      done[cell] = 1;
      checked.push(cell);
      for (const next of neighbours(grid, cell)) {
        if (blocked[next] || done[next]) continue;
        const cost = steps[cell] + 1;
        if (steps[next] !== -1 && steps[next] <= cost) continue;
        steps[next] = cost;
        add(next);
      }
    }
  }
  return { checked, path };
}
