export type GalleryItemType = 'IMAGE' | 'VIDEO_EMBED';

/** Backend `AlbumCardDto`. */
export interface AlbumCard {
  slug: string;
  title: string;
  year: number;
  coverUrl: string | null;
  itemCount: number;
}

export interface AlbumList {
  items: AlbumCard[];
  nextCursor: string | null;
  total: number;
}

export interface GalleryItem {
  id: string;
  type: GalleryItemType;
  /** The picture, or the player of a video. */
  url: string;
  width: number | null;
  height: number | null;
  caption: string | null;
  altText: string | null;
}

export interface Album extends AlbumCard {
  description: string | null;
  event: { slug: string; title: string } | null;
  items: GalleryItem[];
  nextCursor: string | null;
}

export interface AdminItem extends GalleryItem {
  takenAt: string | null;
}

export interface EventOption {
  id: string;
  title: string;
  year: number;
}

export interface AdminAlbum {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  year: number;
  event: { id: string; title: string } | null;
  /** Null = the first picture. */
  coverUrl: string | null;
  deletedAt: string | null;
  items: AdminItem[];
}

export interface AdminAlbumRow extends AlbumCard {
  id: string;
  eventTitle: string | null;
  deletedAt: string | null;
}

export interface AdminAlbumList {
  items: AdminAlbumRow[];
  total: number;
  page: number;
  pageSize: number;
}
