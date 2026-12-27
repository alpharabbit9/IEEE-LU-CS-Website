import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { browserApi } from '@/lib/api/browser-client';
import { ImpactStats } from './components/impact-stats';
import { StatisticsView } from './components/statistics-view';
import type { Statistic } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
jest.mock('@/features/settings/actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn(() => Promise.resolve()),
}));
// jsdom has no PointerEvent, which Base UI's switch creates on a click.
window.PointerEvent ??= MouseEvent as typeof PointerEvent;

const api = browserApi as jest.MockedFunction<typeof browserApi>;

const MEMBERS: Statistic = { key: 'MEMBERS', label: 'Members', value: 1200 };
const EVENTS: Statistic = { key: 'EVENTS', label: 'Events', value: 8 };

describe('ImpactStats', () => {
  let scrollIntoView: () => void;
  let frames: FrameRequestCallback[];
  const animated = () => document.querySelector('[data-count-up]')!.textContent;
  const setup = ({ reduced = false, top = 5000 } = {}) => {
    window.matchMedia = jest.fn(
      () => ({ matches: reduced }) as unknown as MediaQueryList,
    );
    jest
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue({ top } as DOMRect);
    const callbacks: IntersectionObserverCallback[] = [];
    window.IntersectionObserver = jest.fn(
      (callback: IntersectionObserverCallback) => {
        callbacks.push(callback);
        return { observe: jest.fn(), disconnect: jest.fn() };
      },
    ) as unknown as typeof IntersectionObserver;
    scrollIntoView = () =>
      callbacks.forEach((callback) =>
        callback(
          [
            {
              isIntersecting: true,
              boundingClientRect: { top },
            } as IntersectionObserverEntry,
          ],
          {} as IntersectionObserver,
        ),
      );
    frames = [];
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => {
      frames.push(frame);
      return frames.length;
    });
    render(<ImpactStats items={[MEMBERS]} />);
  };
  afterEach(() => jest.restoreAllMocks());

  it('counts up once it is scrolled to, and ends on the real number', () => {
    setup();
    expect(animated()).toBe('0');
    act(() => scrollIntoView());
    frames.shift()!(1000);
    frames.shift()!(1100);
    expect(animated()).not.toBe('0');
    expect(animated()).not.toBe('1,200');
    frames.shift()!(9000);
    expect(animated()).toBe('1,200');
    expect(frames).toHaveLength(0);
  });

  it('tells a screen reader the real number at any time', () => {
    setup();
    expect(screen.getByText('1,200')).toHaveClass('sr-only');
  });

  it.each([
    ['with reduced motion', { reduced: true }],
    ['when already on screen', { top: 100 }],
  ])('shows the final number at once %s', (_, options) => {
    setup(options);
    expect(animated()).toBe('1,200');
  });

  it('shows a zero, and nothing when no number is chosen', () => {
    const { container, rerender } = render(
      <ImpactStats items={[{ ...EVENTS, value: 0 }]} />,
    );
    expect(container.querySelector('[data-count-up]')).toHaveTextContent('0');
    rerender(<ImpactStats items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('StatisticsView', () => {
  const sent = () =>
    api.mock.calls
      .filter(([, options]) => options?.method === 'PUT')
      .map(([, options]) => options?.body);

  beforeEach(() => {
    api.mockReset();
    api.mockImplementation(async () => ({
      shown: [MEMBERS, EVENTS],
      hidden: [],
    }));
    render(
      <QueryClientProvider client={new QueryClient()}>
        <StatisticsView />
      </QueryClientProvider>,
    );
  });

  it('saves labels, order and what is shown, never a value', async () => {
    const label = await screen.findByLabelText('Label for members');
    await userEvent.clear(label);
    await userEvent.type(label, 'People');
    await userEvent.click(
      screen.getByRole('button', { name: 'Move “People” down' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save numbers' }));
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toEqual({
      items: [
        { key: 'EVENTS', label: 'Events' },
        { key: 'MEMBERS', label: 'People' },
      ],
    });

    await userEvent.click(screen.getByRole('switch', { name: 'Show Events' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save numbers' }));
    await waitFor(() => expect(sent()).toHaveLength(2));
    expect(sent()[1]).toEqual({
      items: [{ key: 'MEMBERS', label: 'Members' }],
    });
  });

  it('does not save a shown number without a label', async () => {
    await userEvent.clear(await screen.findByLabelText('Label for events'));
    await userEvent.click(screen.getByRole('button', { name: 'Save numbers' }));
    expect(
      screen.getByText('Every number that is shown needs a label.'),
    ).toBeVisible();
    expect(sent()).toHaveLength(0);
  });
});
