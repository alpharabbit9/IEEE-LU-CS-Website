import { apiRequest } from '@/lib/api/server-client';

/** What a filter in the address may look like. */
export const FILTER = {
  slug: /^[a-z0-9-]{1,200}$/,
  year: /^(19[5-9]\d|20\d\d)$/,
  cursor: /^[\w-]{1,400}$/,
};

/** Reads filters out of the address; anything odd counts as "not set". */
export function readQuery<Name extends string>(
  params: Record<string, string | string[] | undefined>,
  allowed: Record<Name, RegExp>,
): Record<Name, string> {
  return Object.fromEntries(
    Object.entries<RegExp>(allowed).map(([name, pattern]) => {
      const value = params[name];
      return [
        name,
        typeof value === 'string' && pattern.test(value) ? value : '',
      ];
    }),
  ) as Record<Name, string>;
}

/** The address with only the filters that are set. */
export function hrefWith(
  path: string,
  query: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams(
    Object.entries(query).flatMap(([name, value]) =>
      value ? [[name, String(value)]] : [],
    ),
  ).toString();
  return params ? `${path}?${params}` : path;
}

/** Null when the API cannot be reached: the page around it still opens. */
export async function readOrNull<T>(path: string): Promise<T | null> {
  try {
    return await apiRequest<T>(path);
  } catch {
    return null;
  }
}

/** `poster` in the address, `POSTER` in the API. */
export const codeToSlug = (code: string): string =>
  code.toLowerCase().replaceAll('_', '-');

export const slugToCode = (slug: string): string =>
  slug.toUpperCase().replaceAll('-', '_');
