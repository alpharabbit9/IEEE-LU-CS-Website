import { z } from 'zod';
import type { AdminPartner, PartnerInput, PartnerType } from './types';

const date = z.string();

/** The API's rules (ADR 0013), for early help; the API stays the authority. */
export const partnerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Enter the name.')
      .max(120, 'Use at most 120 characters.'),
    type: z.enum(['INDUSTRY', 'COMMUNITY', 'ACADEMIC', 'TECHNICAL']),
    website: z
      .string()
      .trim()
      .max(300, 'Use at most 300 characters.')
      .refine((value) => value === '' || isWebAddress(value), {
        message: 'Enter a full address, like https://example.org.',
      }),
    description: z.string().trim().max(600, 'Use at most 600 characters.'),
    startDate: date,
    endDate: date,
    isFeatured: z.boolean(),
  })
  .refine(
    ({ startDate, endDate }) =>
      startDate === '' || endDate === '' || endDate >= startDate,
    {
      path: ['endDate'],
      message: 'The end date must not be before the start date.',
    },
  );

function isWebAddress(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    return new URL(value).hostname.includes('.');
  } catch {
    return false;
  }
}

export type PartnerValues = z.infer<typeof partnerSchema>;

export function toPartnerValues(
  partner: AdminPartner | undefined,
  defaultType: PartnerType,
): PartnerValues {
  return {
    name: partner?.name ?? '',
    type: partner?.type ?? defaultType,
    website: partner?.website ?? '',
    description: partner?.description ?? '',
    startDate: partner?.startDate ?? '',
    endDate: partner?.endDate ?? '',
    isFeatured: partner?.isFeatured ?? false,
  };
}

export function toPartnerInput(values: PartnerValues): PartnerInput {
  return {
    ...values,
    website: values.website || null,
    description: values.description || null,
    startDate: values.startDate || null,
    endDate: values.endDate || null,
  };
}
