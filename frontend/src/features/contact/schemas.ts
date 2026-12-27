import { z } from 'zod';

/** The API's rules (backend `CreateContactMessageDto`), for early help. */
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter your name.')
    .max(100, 'Use at most 100 characters.'),
  email: z
    .string()
    .trim()
    .max(254, 'Use at most 254 characters.')
    .pipe(z.email('Enter an email address like name@example.org.')),
  subject: z
    .string()
    .trim()
    .min(3, 'Say in a few words what this is about.')
    .max(150, 'Use at most 150 characters.'),
  message: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters.')
    .max(5000, 'Use at most 5,000 characters.'),
  /** Hidden from people; only scripts fill it in. */
  extraInfo: z.string(),
});

export type ContactValues = z.infer<typeof contactSchema>;
