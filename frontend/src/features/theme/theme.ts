export type Theme = 'light' | 'dark';

/** Holds nothing but the choice, so page scripts may read and write it. */
export const THEME_COOKIE = 'theme';
const YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Undefined for no choice, or for anything odd in the cookie: then the system decides. */
export const parseTheme = (value: string | undefined): Theme | undefined =>
  value === 'light' || value === 'dark' ? value : undefined;

/** What is on screen now: the choice, or else what the system asks for. */
export const currentTheme = (): Theme =>
  parseTheme(document.documentElement.dataset.theme) ??
  (window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light');

export function chooseTheme(theme: Theme): void {
  const root = document.documentElement;
  root.toggleAttribute('data-theme-switching', true);
  root.dataset.theme = theme;
  // Reading a style makes the browser apply the new colours before transitions come back.
  void window.getComputedStyle(root).color;
  requestAnimationFrame(() => root.removeAttribute('data-theme-switching'));

  const secure = window.location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${YEAR_SECONDS}; samesite=lax${secure}`;
}
