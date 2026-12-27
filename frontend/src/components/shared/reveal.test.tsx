import { act, render, screen } from '@testing-library/react';
import { Reveal } from './reveal';

type Entry = Pick<
  IntersectionObserverEntry,
  'isIntersecting' | 'boundingClientRect'
>;
let report: (entry: Entry) => void;
const disconnect = jest.fn();

beforeEach(() => {
  disconnect.mockClear();
  window.IntersectionObserver = class {
    constructor(callback: (entries: Entry[]) => void) {
      report = (entry) => act(() => callback([entry]));
    }
    observe = jest.fn();
    disconnect = disconnect;
  } as unknown as typeof IntersectionObserver;
});

const at = (top: number, isIntersecting: boolean): Entry => ({
  isIntersecting,
  boundingClientRect: { top } as DOMRectReadOnly,
});

it('leaves what is already on the screen alone', () => {
  render(<Reveal>Words</Reveal>);
  report(at(window.innerHeight - 10, false));
  expect(screen.getByText('Words')).not.toHaveAttribute('data-reveal');
  expect(disconnect).toHaveBeenCalled();
});

it('hides what is below the screen until it is scrolled to, once', () => {
  render(<Reveal>Words</Reveal>);
  const words = screen.getByText('Words');
  expect(words).not.toHaveAttribute('data-reveal');
  report(at(window.innerHeight + 500, false));
  expect(words).toHaveAttribute('data-reveal', 'hidden');
  expect(disconnect).not.toHaveBeenCalled();
  report(at(window.innerHeight - 200, true));
  expect(words).toHaveAttribute('data-reveal', 'shown');
  expect(disconnect).toHaveBeenCalled();
});
