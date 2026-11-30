import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signIn } from '../actions/sign-in';
import { LoginForm } from './login-form';

jest.mock('../actions/sign-in', () => ({ signIn: jest.fn() }));
const signInMock = jest.mocked(signIn);

describe('LoginForm', () => {
  beforeEach(() => {
    signInMock.mockReset();
  });

  it('shows inline errors tied to their fields and does not submit an empty form', async () => {
    const user = userEvent.setup();
    render(<LoginForm next="/" />);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const email = screen.getByLabelText('Email');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Enter your email address.');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Enter your password.',
    );
    expect(email).toHaveFocus();
    expect(signInMock).not.toHaveBeenCalled();
  });

  it('rejects a malformed email before calling the server', async () => {
    const user = userEvent.setup();
    render(<LoginForm next="/" />);

    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.type(screen.getByLabelText('Password'), 'whatever');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('Enter a valid email address.'),
    ).toBeInTheDocument();
    expect(signInMock).not.toHaveBeenCalled();
  });

  it('sends the trimmed values with the safe next path, showing a busy button meanwhile', async () => {
    let finish: (value: Awaited<ReturnType<typeof signIn>>) => void = () => {};
    signInMock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const user = userEvent.setup();
    render(<LoginForm next="/dashboard" />);

    await user.type(screen.getByLabelText('Email'), '  member@example.com ');
    await user.type(screen.getByLabelText('Password'), 'secret-pass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const busy = await screen.findByRole('button', { name: 'Signing in…' });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute('aria-busy', 'true');
    expect(signInMock).toHaveBeenCalledWith(
      { email: 'member@example.com', password: 'secret-pass' },
      '/dashboard',
    );

    finish({ ok: false, message: 'Email or password is incorrect.' });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email or password is incorrect.',
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled(),
    );
  });

  it('links to the password reset page', () => {
    render(<LoginForm next="/" />);
    expect(
      screen.getByRole('link', { name: 'Forgot your password?' }),
    ).toHaveAttribute('href', '/forgot-password');
  });
});
