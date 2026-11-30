/** Same-site paths go through `next/link`; `https://` links are plain anchors. */
export function isInternalUrl(url: string): boolean {
  return url.startsWith('/');
}

/**
 * Whether a navigation link points at the current page (design.md §9: underlined in
 * `primary-500`). Home is current only on `/`; any other path also on its sub-pages. Query strings
 * and fragments are ignored; external links are never current.
 */
export function isActiveUrl(url: string, pathname: string): boolean {
  if (!isInternalUrl(url)) return false;
  const path = url.split(/[?#]/, 1)[0] || '/';
  if (path === '/') return pathname === '/';
  const base = path.endsWith('/') ? path.slice(0, -1) : path;
  return pathname === base || pathname.startsWith(`${base}/`);
}
