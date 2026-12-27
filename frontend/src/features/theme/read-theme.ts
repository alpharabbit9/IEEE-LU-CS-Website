import { cookies } from 'next/headers';
import { parseTheme, type Theme, THEME_COOKIE } from './theme';

/** The visitor's choice, for the first paint (NFR-09). */
export async function readTheme(): Promise<Theme | undefined> {
  return parseTheme((await cookies()).get(THEME_COOKIE)?.value);
}
