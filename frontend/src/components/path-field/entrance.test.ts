import { wallScale } from './entrance';

it('goes back through the room and lands exactly on the grid', () => {
  expect(wallScale(0)).toBeGreaterThan(wallScale(500));
  expect(wallScale(500)).toBeGreaterThan(wallScale(1050));
  expect(wallScale(1400)).toBeGreaterThan(wallScale(1050));
  expect(wallScale(1700)).toBe(1);
  expect(wallScale(5000)).toBe(1);
});
