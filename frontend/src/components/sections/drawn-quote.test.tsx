import { render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { DrawnQuote } from './drawn-quote';

const observe = jest.fn();

beforeEach(() => {
  observe.mockClear();
  window.IntersectionObserver = jest.fn(() => ({
    observe,
    disconnect: jest.fn(),
  })) as unknown as typeof IntersectionObserver;
  window.matchMedia = jest.fn(() => ({
    matches: false,
  })) as unknown as typeof window.matchMedia;
});

const typed = (container: HTMLElement) =>
  container.querySelector('[data-typed]');

it('waits to be scrolled to, with the whole quote there for screen readers', () => {
  const { container } = render(
    <DrawnQuote text="Keep building." by="editor" />,
  );
  expect(observe).toHaveBeenCalledTimes(1);
  expect(typed(container)).toBeEmptyDOMElement();
  expect(screen.getAllByText('Keep building.')[0]).toHaveClass('sr-only');
});

it('survives being mounted twice, as in development', () => {
  const { container } = render(
    <StrictMode>
      <DrawnQuote text="Keep building." by="editor" />
    </StrictMode>,
  );
  expect(observe).toHaveBeenCalledTimes(2);
  expect(typed(container)).toBeEmptyDOMElement();
});
