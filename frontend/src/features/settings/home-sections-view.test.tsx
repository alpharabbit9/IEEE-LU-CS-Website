import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { browserApi } from '@/lib/api/browser-client';
import { refreshPublicSite } from './actions/refresh-public-site';
import { HomeSectionsView } from './components/home-sections-view';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
jest.mock('./actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn(() => Promise.resolve()),
}));
// jsdom has no PointerEvent, which Base UI's switch creates on a click.
window.PointerEvent ??= MouseEvent as typeof PointerEvent;

const api = browserApi as jest.MockedFunction<typeof browserApi>;

it('switches a section off, saves only what is hidden and refreshes Home', async () => {
  const sections = [
    { key: 'EVENTS', label: 'Events', isVisible: true },
    { key: 'TEAM', label: 'Our team', isVisible: false },
    { key: 'PARTNERS', label: 'Partners', isVisible: true },
    { key: 'POSTS', label: 'Recent posts', isVisible: true },
  ];
  api.mockResolvedValue({ sections });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <HomeSectionsView />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  expect(
    await screen.findByRole('switch', { name: 'Our team' }),
  ).not.toBeChecked();
  // Home no longer has this section, so there is nothing to switch.
  expect(screen.queryByText('Recent posts')).toBeNull();
  await user.click(screen.getByRole('switch', { name: 'Partners' }));
  await user.click(screen.getByRole('button', { name: 'Save Home page' }));
  await waitFor(() =>
    expect(api).toHaveBeenLastCalledWith('/admin/settings/home-sections', {
      method: 'PUT',
      body: { hidden: ['TEAM', 'PARTNERS'] },
    }),
  );
  expect(await screen.findByText('Home page saved')).toBeInTheDocument();
  expect(refreshPublicSite).toHaveBeenCalledWith('settings');
});
