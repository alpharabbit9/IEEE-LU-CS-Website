import { z } from 'zod';
import type { PostRecord } from './types';

export const MAX_TAGS = 8;

/** POST-01..03. The API checks again, and only it decides whether a text is complete. */
export const postSchema = z.object({
  title: z.string().trim().min(3, 'Write a title of at least 3 letters.'),
  typeId: z.string().min(1, 'Choose a type.'),
  body: z.string(),
  tags: z.array(z.string()),
});

export type PostValues = z.infer<typeof postSchema>;

export const toValues = (from?: PostRecord): PostValues => ({
  title: from?.title ?? '',
  typeId: from?.type.id ?? '',
  body: from?.body ?? '',
  tags: from?.tags ?? [],
});
