import { findPath, type Grid } from './search';

/** `#` is a wall, `s` the start and `g` the goal. */
function read(...lines: string[]): [Grid, number, number] {
  const cells = lines.join('');
  return [
    {
      cols: lines[0].length,
      rows: lines.length,
      blocked: Uint8Array.from(cells, (cell) => (cell === '#' ? 1 : 0)),
    },
    cells.indexOf('s'),
    cells.indexOf('g'),
  ];
}

describe('findPath', () => {
  const [grid, start, goal] = read('......', '.s.#g.', '...#..', '......');

  it.each(['astar', 'breadth'] as const)(
    'finds a shortest way around a wall, one step at a time (%s)',
    (method) => {
      const { path } = findPath(grid, start, goal, method);
      expect(path).toHaveLength(6);
      expect(path[0]).toBe(start);
      expect(path.at(-1)).toBe(goal);
      for (let i = 1; i < path.length; i += 1) {
        expect([1, grid.cols]).toContain(Math.abs(path[i] - path[i - 1]));
        expect(grid.blocked[path[i]]).toBe(0);
      }
    },
  );

  it('looks at fewer cells with A* than breadth-first', () => {
    const count = (method: 'astar' | 'breadth') =>
      findPath(grid, start, goal, method).checked.length;
    expect(count('astar')).toBeLessThan(count('breadth'));
  });

  it.each(['astar', 'breadth'] as const)(
    'takes the shortest way closest to the trail, and has checked all of it (%s)',
    (method) => {
      const [open, from, to] = read('s...', '....', '...g');
      const overTop = findPath(open, from, to, method, [3, 7]);
      expect(overTop.path).toEqual([0, 1, 2, 3, 7, 11]);
      const alongBottom = findPath(open, from, to, method, [8, 9, 10]);
      expect(alongBottom.path).toEqual([0, 4, 8, 9, 10, 11]);
      for (const { path, checked } of [overTop, alongBottom])
        expect(checked).toEqual(expect.arrayContaining(path));
    },
  );

  it('has no path when the goal is walled in, and does not step over an edge', () => {
    const [closed, from, to] = read('s.#g', '..##', '....');
    const { path, checked } = findPath(closed, from, to, 'astar');
    expect(path).toEqual([]);
    expect(checked).toHaveLength(8);
  });
});
