import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSession } from '../hooks/use-session';
import { ProfileMenu } from './profile-menu';

jest.mock('../actions/sign-out', () => ({ signOut: jest.fn() }));
jest.mock('../hooks/use-session', () => ({ useSession: jest.fn() }));
const useSessionMock = jest.mocked(useSession);

function renderMenu() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfileMenu />
      <button type="button">Elsewhere</button>
    </QueryClientProvider>,
  );
}

describe('ProfileMenu', () => {
  beforeEach(() => {
    useSessionMock.mockReturnValue({
      isPending: false,
      data: {
        member: { fullName: 'Jane Q. Doe', preferredName: 'Jane' },
        roles: ['MEMBER'],
      },
    } as ReturnType<typeof useSession>);
  });

  const trigger = () => screen.getByRole('button', { name: 'Profile' });

  it('is closed at first and says it opens a menu', () => {
    renderMenu();
    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens with Enter, focuses My Profile and names the member', async () => {
    const user = userEvent.setup();
    renderMenu();

    trigger().focus();
    await user.keyboard('{Enter}');

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'My Profile' })).toHaveFocus();
    expect(screen.getByText('Jane')).toBeInTheDocument();
  });

  it('leads admins, and nobody else, to the dashboard', async () => {
    const user = userEvent.setup();
    const { unmount } = renderMenu();
    await user.click(trigger());
    expect(
      screen.queryByRole('menuitem', { name: 'Dashboard' }),
    ).not.toBeInTheDocument();
    unmount();

    useSessionMock.mockReturnValue({
      isPending: false,
      data: {
        member: { fullName: 'Jane Q. Doe', preferredName: 'Jane' },
        roles: ['DEPARTMENT_ADMIN'],
      },
    } as ReturnType<typeof useSession>);
    renderMenu();
    await user.click(trigger());
    expect(screen.getByRole('menuitem', { name: 'Dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
  });

  it('opens with ArrowDown and closes with Escape, returning focus to the trigger', async () => {
    const user = userEvent.setup();
    renderMenu();

    trigger().focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'My Profile' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it('closes when focus or a click moves elsewhere', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(trigger());
    await user.keyboard('{Tab}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger());
    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('shows a skeleton with an accessible label while the name loads', async () => {
    useSessionMock.mockReturnValue({
      isPending: true,
      data: undefined,
    } as ReturnType<typeof useSession>);
    const user = userEvent.setup();
    renderMenu();

    await user.click(trigger());

    expect(screen.getByText('Loading your name')).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Log out' }),
    ).toBeInTheDocument();
  });
});
