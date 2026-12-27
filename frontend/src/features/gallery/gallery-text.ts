import type { GalleryItem } from './types';

/** Alternative text: what the admin wrote, or else the caption, or else where it belongs. */
export function itemAlt(
  item: Pick<GalleryItem, 'altText' | 'caption' | 'type'>,
  album: string,
): string {
  const kind = item.type === 'IMAGE' ? 'Photo' : 'Video';
  return item.altText ?? item.caption ?? `${kind} from ${album}`;
}

export const countText = (count: number): string =>
  count === 1 ? '1 item' : `${count} items`;
