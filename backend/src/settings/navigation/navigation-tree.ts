import type { PublicNavigationItemDto } from './dto/public-navigation.dto.js';

/** The columns the public tree is built from; ordered by display order, then age, then id. */
export interface NavigationRow {
  readonly id: string;
  readonly label: string;
  readonly url: string | null;
  readonly parentId: string | null;
  readonly isVisible: boolean;
  readonly requiredPermission: string | null;
}

/**
 * Builds the public two-level tree for one caller (ADM-04): hidden items and everything under them
 * are left out, an item needing a permission the caller lacks is left out, and a heading (no URL)
 * left with no children is dropped so the header or footer degrades cleanly.
 */
export function buildPublicTree(
  rows: readonly NavigationRow[],
  permissions: ReadonlySet<string>,
): PublicNavigationItemDto[] {
  const allowed = (row: NavigationRow) =>
    row.isVisible &&
    (row.requiredPermission === null ||
      permissions.has(row.requiredPermission));

  const childrenOf = new Map<string, NavigationRow[]>();
  for (const row of rows) {
    if (row.parentId === null || !allowed(row)) continue;
    const siblings = childrenOf.get(row.parentId) ?? [];
    siblings.push(row);
    childrenOf.set(row.parentId, siblings);
  }

  const tree: PublicNavigationItemDto[] = [];
  for (const row of rows) {
    if (row.parentId !== null || !allowed(row)) continue;
    const children = (childrenOf.get(row.id) ?? []).map((child) => ({
      id: child.id,
      label: child.label,
      // A child always has a URL (DB CHECK); the fallback only satisfies the type.
      url: child.url ?? '/',
      children: [],
    }));
    if (row.url === null && children.length === 0) continue;
    tree.push({ id: row.id, label: row.label, url: row.url, children });
  }
  return tree;
}
