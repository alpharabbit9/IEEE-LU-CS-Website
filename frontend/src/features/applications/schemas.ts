import { z } from 'zod';

const IDENTIFIER = /^[A-Za-z0-9-]{1,32}$/;
const PHONE = /^\+?(?:[ ()-]*\d){7,15}[ ()-]*$/;

/** The API's rules (backend `CreateApplicationDto`), for early help. */
export const applicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter your full name.')
    .max(120, 'Use at most 120 characters.'),
  email: z
    .string()
    .trim()
    .max(254, 'Use at most 254 characters.')
    .pipe(z.email('Enter an email address like name@example.org.')),
  phone: z
    .string()
    .trim()
    .max(30, 'Use at most 30 characters.')
    .regex(PHONE, 'Enter a phone number of 7 to 15 digits.'),
  studentId: z
    .string()
    .trim()
    .min(1, 'Enter your student ID.')
    .regex(IDENTIFIER, 'Use only letters, digits and hyphens.'),
  department: z
    .string()
    .trim()
    .min(1, 'Enter your department.')
    .max(100, 'Use at most 100 characters.'),
  batch: z
    .string()
    .trim()
    .min(1, 'Enter your batch.')
    .max(20, 'Use at most 20 characters.'),
  ieeeMembershipNumber: z
    .string()
    .trim()
    .refine((value) => value === '' || IDENTIFIER.test(value), {
      message: 'Use only letters, digits and hyphens.',
    }),
  interests: z
    .string()
    .trim()
    .min(2, 'Name at least one interest.')
    .max(1000, 'Use at most 1,000 characters.'),
  motivation: z
    .string()
    .trim()
    .min(20, 'Write at least 20 characters.')
    .max(3000, 'Use at most 3,000 characters.'),
  /** Hidden from people; only scripts fill it in. */
  extraInfo: z.string(),
});

export type ApplicationValues = z.infer<typeof applicationSchema>;

export const rejectSchema = z.object({
  note: z
    .string()
    .trim()
    .min(3, 'Say briefly why.')
    .max(1000, 'Use at most 1,000 characters.'),
});
