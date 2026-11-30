import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { usePathname } from 'next/navigation';
import { useUiStore } from '@/stores/ui.store';
import { DashboardDrawer } from './dashboard-drawer';

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }));
jest.mocked(usePathname).mockReturnValue('/dashboard');

/** jsdom has no matchMedia; this one lets a test cross the desktop breakpoint. */
function mockViewport(initiallyDesktop: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: initiallyDesktop,
    addEventListener: (_type: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.delete(listener),
  };
  window.matchMedia = jest.fn(() => query as unknown as MediaQueryList);
  return {
    widenToDesktop: () => {
      query.matches = true;
      listeners.forEach((listener) => listener());
    },
  };
}

const trigger = () => screen.getByRole('button', { name: 'Dashboard menu' });

describe('DashboardDrawer', () => {
  beforeEach(() => {
    useUiStore.setState({ sidebarOpen: false });
    mockViewport(false);
  });

  it('opens the dashboard navigation in a labelled dialog', async () => {
    const user = userEvent.setup();
    render(<DashboardDrawer permissions={[]} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(trigger());

    const dialog = await screen.findByRole('dialog', { name: 'Dashboard' });
    expect(dialog).toBeInTheDocument();
    expect(useUiStore.getState().sidebarOpen).toBe(true);
    expect(
      screen.getByRole('navigation', { name: 'Dashboard' }),
    ).toContainElement(screen.getByRole('link', { name: 'Overview' }));
  });

  it('opens from the keyboard and moves focus into the drawer', async () => {
    const user = userEvent.setup();
    render(<DashboardDrawer permissions={[]} />);

    trigger().focus();
    await user.keyboard('{Enter}');

    const dialog = await screen.findByRole('dialog');
    await waitFor(() =>
      expect(dialog).toContainElement(document.activeElement as HTMLElement),
    );
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<DashboardDrawer permissions={[]} />);
    await user.click(trigger());
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(useUiStore.getState().sidebarOpen).toBe(false);
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('closes from its close button', async () => {
    const user = userEvent.setup();
    render(<DashboardDrawer permissions={[]} />);
    await user.click(trigger());

    await user.click(
      await screen.findByRole('button', { name: 'Close dashboard menu' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('closes when a link is chosen', async () => {
    const user = userEvent.setup();
    render(<DashboardDrawer permissions={[]} />);
    await user.click(trigger());

    await user.click(await screen.findByRole('link', { name: 'Overview' }));

    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });

  it('closes when the window widens to the desktop sidebar', async () => {
    const viewport = mockViewport(false);
    const user = userEvent.setup();
    render(<DashboardDrawer permissions={[]} />);
    await user.click(trigger());
    await screen.findByRole('dialog');

    act(() => viewport.widenToDesktop());

    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });
});
