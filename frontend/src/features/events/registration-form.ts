import { z } from 'zod';
import type { RegistrationField, RegistrationFieldKey } from './types';

export type RegistrationValues = Record<
  RegistrationFieldKey | 'extraInfo',
  string
>;

export const EMPTY_REGISTRATION: RegistrationValues = {
  name: '',
  email: '',
  studentId: '',
  department: '',
  batch: '',
  phone: '',
  extraInfo: '',
};

export const FIELD_LABELS: Record<RegistrationFieldKey, string> = {
  name: 'Full name',
  email: 'Email',
  studentId: 'Student or member ID',
  department: 'Department',
  batch: 'Batch',
  phone: 'Phone',
};

const text = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters.`);
const pattern = (max: number, valid: RegExp, message: string) =>
  text(max).refine((value) => value === '' || valid.test(value), message);

const RULES = {
  name: text(120).refine(
    (value) => value === '' || value.length >= 2,
    'Enter your full name.',
  ),
  email: text(254).refine(
    (value) => value === '' || z.email().safeParse(value).success,
    'Enter an email address like name@example.org.',
  ),
  studentId: pattern(
    32,
    /^[A-Za-z0-9-]+$/,
    'Use letters, digits and hyphens only.',
  ),
  department: text(100),
  batch: text(20),
  phone: pattern(
    30,
    /^\+?(?:[ ()-]*\d){7,15}[ ()-]*$/,
    'Enter a phone number of 7 to 15 digits.',
  ),
} satisfies Record<RegistrationFieldKey, z.ZodType<string>>;

const REQUIRED: Record<RegistrationFieldKey, string> = {
  name: 'Enter your name.',
  email: 'Enter your email address.',
  studentId: 'Enter your student or member ID.',
  department: 'Enter your department.',
  batch: 'Enter your batch.',
  phone: 'Enter your phone number.',
};

/** The form of one event (EVT-13): a field it does not ask for is accepted as it is and never sent. */
export function registrationSchema(fields: readonly RegistrationField[]) {
  const rule = (key: RegistrationFieldKey): z.ZodType<string, string> => {
    const field = fields.find((one) => one.key === key);
    if (!field) return z.string();
    return field.isRequired
      ? RULES[key].refine((value) => value !== '', REQUIRED[key])
      : RULES[key];
  };
  return z.object({
    name: rule('name'),
    email: rule('email'),
    studentId: rule('studentId'),
    department: rule('department'),
    batch: rule('batch'),
    phone: rule('phone'),
    extraInfo: z.string(),
  });
}
