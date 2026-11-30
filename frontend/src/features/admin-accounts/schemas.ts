import { z } from 'zod';

/**
 * Form validation for the admin-accounts dialogs. UX only: the API repeats every rule and is the
 * authority (AGENTS.md §8). Messages are plain language (ADM-01).
 */
const roleCode = z.enum(
  ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  {
    error: 'Choose a role.',
  },
);

const SECTION_REQUIRED = 'Choose at least one section for a Department Admin.';

/** Sections are only sent for a Department Admin, who needs at least one. */
function withSections<T extends { roleCode: string; scopes: string[] }>(
  value: T,
  context: z.RefinementCtx,
): void {
  if (value.roleCode === 'DEPARTMENT_ADMIN' && value.scopes.length === 0) {
    context.addIssue({
      code: 'custom',
      path: ['scopes'],
      message: SECTION_REQUIRED,
    });
  }
}

export const inviteAdminSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Enter the person’s full name.')
      .max(120, 'Use at most 120 characters.'),
    email: z
      .string()
      .trim()
      .min(1, 'Enter the person’s email address.')
      .max(254, 'Use at most 254 characters.')
      .pipe(z.email({ message: 'Enter a valid email address.' })),
    roleCode,
    scopes: z.array(z.string()),
  })
  .superRefine(withSections);

export type InviteAdminValues = z.input<typeof inviteAdminSchema>;

export const assignRoleSchema = z
  .object({ roleCode, scopes: z.array(z.string()) })
  .superRefine(withSections);

export type AssignRoleValues = z.input<typeof assignRoleSchema>;

export const sectionsSchema = z.object({
  scopes: z.array(z.string()).min(1, SECTION_REQUIRED),
});

export type SectionsValues = z.input<typeof sectionsSchema>;

/** The request body: sections only travel with the Department Admin role. */
export function roleRequest<T extends { roleCode: string; scopes: string[] }>(
  values: T,
): Omit<T, 'scopes'> & { scopes?: string[] } {
  const { scopes, ...rest } = values;
  return values.roleCode === 'DEPARTMENT_ADMIN' ? { ...rest, scopes } : rest;
}
