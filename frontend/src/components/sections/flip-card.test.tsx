import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlipCard } from './flip-card';

describe('FlipCard', () => {
  it('turns with the keyboard and back, and leaves a mouse click to the hover', async () => {
    render(
      <FlipCard title="Learn" drawing={null}>
        Seminars
      </FlipCard>,
    );
    const button = screen.getByRole('button', { name: 'Learn' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Seminars')).toBeInTheDocument();

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-expanded', 'false');

    const click = new MouseEvent('click', { bubbles: true });
    Object.defineProperty(click, 'pointerType', { value: 'mouse' });
    fireEvent(button, click);
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});
