import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeToggle } from './components/theme-toggle';
import { parseTheme } from './theme';

const systemIs = (dark: boolean) => {
  window.matchMedia = jest.fn(
    () => ({ matches: dark }) as unknown as MediaQueryList,
  );
};
afterEach(() => {
  delete document.documentElement.dataset.theme;
  document.cookie = 'theme=; path=/; max-age=0';
});

it('starts from the system’s theme, then remembers the choice', async () => {
  systemIs(true);
  render(<ThemeToggle />);
  const button = screen.getByRole('button');
  await userEvent.click(button);
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(document.cookie).toContain('theme=light');
  await userEvent.click(button);
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(document.cookie).toContain('theme=dark');
});

it('ignores anything odd in the cookie', () => {
  expect(parseTheme('dark')).toBe('dark');
  expect(parseTheme('"><script>')).toBeUndefined();
  expect(parseTheme(undefined)).toBeUndefined();
});
