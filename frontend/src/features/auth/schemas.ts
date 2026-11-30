import { z } from 'zod';

/**
 * Form rules. They mirror the backend DTOs so mistakes are caught before a round trip, but the
 * backend stays the authority (AGENTS.md §8).
 */

const email = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .max(254, 'Use at most 254 characters.')
  .pipe(z.email({ message: 'Enter a valid email address.' }));

/** Supabase hashes with bcrypt, which ignores everything past 72 bytes. */
const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.');

const identifier = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter your ${label}.`)
    .max(32, 'Use at most 32 characters.')
    .regex(/^[A-Za-z0-9-]+$/, 'Use only letters, digits and hyphens.');

const text = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, `Use at most ${max} characters.`);

const passwordsMatch = (values: {
  password: string;
  confirmPassword: string;
}) => values.password === values.confirmPassword;

const MISMATCH = {
  path: ['confirmPassword'],
  message: 'The passwords do not match.',
};

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
});

/** ADR 0006 §4: only fullName and ieeeId are checked against the roster. */
export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Enter your full name as registered with the club.')
      .max(120, 'Use at most 120 characters.'),
    ieeeId: identifier('IEEE ID'),
    email,
    password: newPassword,
    confirmPassword: z.string().min(1, 'Enter the password again.'),
    studentId: identifier('student ID'),
    department: text('Enter your department.', 100),
    batch: text('Enter your batch.', 20),
    section: text('Enter your section.', 20),
  })
  .refine(passwordsMatch, MISMATCH);

export const forgotPasswordSchema = z.object({ email });

export const setPasswordSchema = z
  .object({
    password: newPassword,
    confirmPassword: z.string().min(1, 'Enter the password again.'),
  })
  .refine(passwordsMatch, MISMATCH);

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type SetPasswordValues = z.infer<typeof setPasswordSchema>;

/** First message per field, for returning server-side validation failures to the form. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !(field in result)) result[field] = issue.message;
  }
  return result;
}
