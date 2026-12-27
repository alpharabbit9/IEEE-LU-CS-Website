import { z } from 'zod';
import type { AdminAlbum, AdminItem } from './types';

const YEAR = 'Enter a year between 1990 and 2100.';

/** The API's rules (ADR 0035), for early help; the API stays the authority. */
export const albumSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Enter a title.')
    .max(160, 'Use at most 160 characters.'),
  year: z
    .string()
    .trim()
    .regex(/^\d{4}$/, YEAR)
    .refine((value) => Number(value) >= 1990 && Number(value) <= 2100, YEAR),
  description: z.string().trim().max(2000, 'Use at most 2,000 characters.'),
});
export type AlbumValues = z.infer<typeof albumSchema>;

export const toAlbumValues = (album?: AdminAlbum): AlbumValues => ({
  title: album?.title ?? '',
  year: String(album?.year ?? new Date().getFullYear()),
  description: album?.description ?? '',
});

export const toAlbumInput = (values: AlbumValues, eventId: string | null) => ({
  title: values.title,
  year: Number(values.year),
  description: values.description || null,
  eventId,
});
export type AlbumInput = ReturnType<typeof toAlbumInput>;

export const itemSchema = z.object({
  altText: z.string().trim().max(300, 'Use at most 300 characters.'),
  caption: z.string().trim().max(300, 'Use at most 300 characters.'),
  takenAt: z.string(),
});
export type ItemValues = z.infer<typeof itemSchema>;

export const toItemValues = (item: AdminItem): ItemValues => ({
  altText: item.altText ?? '',
  caption: item.caption ?? '',
  takenAt: item.takenAt ?? '',
});

export const videoSchema = z.object({
  url: z
    .string()
    .trim()
    .regex(
      /^https:\/\/([\w-]+\.)*(youtube\.com|youtu\.be|vimeo\.com)\/.+/i,
      'Enter the address of a video on YouTube or Vimeo.',
    ),
  caption: z.string().trim().max(300, 'Use at most 300 characters.'),
});
export type VideoValues = z.infer<typeof videoSchema>;
