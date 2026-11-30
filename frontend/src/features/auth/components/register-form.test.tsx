import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { register } from '../actions/register';
import { MESSAGES } from '../error-messages';
import { RegisterForm } from './register-form';

jest.mock('../actions/register', () => ({ register: jest.fn() }));
const registerMock = jest.mocked(register);

const VALUES = {
  'Full name': 'Jane Q. Doe',
  'IEEE ID': 'lm00001',
  Email: 'jane@example.com',
  'Student ID': '0182220000001',
  Department: 'CSE',
  Batch: '62',
  Section: 'B',
  Password: 'long enough password',
  'Confirm password': 'long enough password',
};

async function fill(user: UserEvent, values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    await user.type(screen.getByLabelText(label), value);
  }
}

describe('RegisterForm', () => {
  beforeEach(() => {
    registerMock.mockReset();
  });

  it('groups the roster fields apart from the personal details', () => {
    render(<RegisterForm next="/" />);

    const roster = screen.getByRole('group', { name: 'Club membership' });
    expect(within(roster).getByLabelText('Full name')).toBeInTheDocument();
    expect(within(roster).getByLabelText('IEEE ID')).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('group', { name: 'Your details' }),
      ).getByLabelText('Section'),
    ).toBeInTheDocument();
  });

  it('requires every field', async () => {
    const user = userEvent.setup();
    render(<RegisterForm next="/" />);

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    for (const label of Object.keys(VALUES)) {
      expect(screen.getByLabelText(label)).toHaveAttribute(
        'aria-invalid',
        'true',
      );
    }
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('catches mismatched passwords before calling the server', async () => {
    const user = userEvent.setup();
    render(<RegisterForm next="/" />);

    await fill(user, { ...VALUES, 'Confirm password': 'something else' });
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      screen.getByLabelText('Confirm password'),
    ).toHaveAccessibleDescription('The passwords do not match.');
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('shows "Invalid IEEE ID" when the roster does not match', async () => {
    registerMock.mockResolvedValue({
      ok: false,
      message: MESSAGES.invalidIeeeId,
      fieldErrors: { ieeeId: 'Invalid IEEE ID.' },
    });
    const user = userEvent.setup();
    render(<RegisterForm next="/me" />);

    await fill(user, VALUES);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /^Invalid IEEE ID\. No club member with this IEEE ID and name/,
    );
    const ieeeId = screen.getByLabelText('IEEE ID');
    expect(ieeeId).toHaveAttribute('aria-invalid', 'true');
    expect(ieeeId).toHaveAccessibleDescription(
      'The IEEE ID given to you by the club. Invalid IEEE ID.',
    );
    expect(ieeeId).toHaveFocus();
    expect(registerMock).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: 'Jane Q. Doe',
        ieeeId: 'lm00001',
        section: 'B',
      }),
      '/me',
    );
  });
});
