/** What a registration form can ask for (EVT-13), in the order it asks. */
export const REGISTRATION_FIELD_KEYS = [
  'name',
  'email',
  'studentId',
  'department',
  'batch',
  'phone',
] as const;
export type RegistrationFieldKey = (typeof REGISTRATION_FIELD_KEYS)[number];

export interface RegistrationField {
  key: RegistrationFieldKey;
  isEnabled: boolean;
  isRequired: boolean;
}

/** Without a name and an address nobody could be confirmed or told anything. */
export const ALWAYS_REQUIRED: readonly RegistrationFieldKey[] = [
  'name',
  'email',
];

const DEFAULTS: Record<RegistrationFieldKey, Omit<RegistrationField, 'key'>> = {
  name: { isEnabled: true, isRequired: true },
  email: { isEnabled: true, isRequired: true },
  studentId: { isEnabled: true, isRequired: false },
  department: { isEnabled: true, isRequired: false },
  batch: { isEnabled: true, isRequired: false },
  phone: { isEnabled: false, isRequired: false },
};

/** The stored configuration completed with the defaults: always every field, in order. */
export function registrationFields(
  rows: readonly {
    fieldKey: string;
    isEnabled: boolean;
    isRequired: boolean;
  }[],
): RegistrationField[] {
  return REGISTRATION_FIELD_KEYS.map((key) => {
    const row = rows.find(({ fieldKey }) => fieldKey === key);
    if (!row || ALWAYS_REQUIRED.includes(key)) return { key, ...DEFAULTS[key] };
    return { key, isEnabled: row.isEnabled, isRequired: row.isRequired };
  });
}
