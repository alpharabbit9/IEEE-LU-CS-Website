import { z } from 'zod';

/** A full web address, or nothing. The API checks again. */
export const optionalUrl = z
  .string()
  .trim()
  .refine(
    (url) => url === '' || /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url),
    'Use a full address, starting with https://.',
  );
