import { isActiveUrl, isInternalUrl } from './nav-links';

describe('isActiveUrl', () => {
  it('marks Home current only on /', () => {
    expect(isActiveUrl('/', '/')).toBe(true);
    expect(isActiveUrl('/', '/events')).toBe(false);
  });

  it('marks a section current on the page and its sub-pages', () => {
    expect(isActiveUrl('/events', '/events')).toBe(true);
    expect(isActiveUrl('/events', '/events/hackathon-2026')).toBe(true);
    expect(isActiveUrl('/events/', '/events')).toBe(true);
    expect(isActiveUrl('/events', '/eventsx')).toBe(false);
  });

  it('ignores query strings and fragments', () => {
    expect(isActiveUrl('/about#mission', '/about')).toBe(true);
    expect(isActiveUrl('/events?year=2026', '/events')).toBe(true);
  });

  it('never marks an external link current', () => {
    expect(isActiveUrl('https://www.ieee.org/', '/')).toBe(false);
    expect(isInternalUrl('https://www.ieee.org/')).toBe(false);
    expect(isInternalUrl('/events')).toBe(true);
  });
});
