'use client';

import type { UseFormRegisterReturn } from 'react-hook-form';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { ADMIN_ROLES } from '../roles';
import type { AdminRole } from '../types';

interface RoleSelectProps {
  id: string;
  registration: UseFormRegisterReturn<'roleCode'>;
  error?: string;
  /** Roles the account already holds are left out. */
  exclude?: readonly AdminRole[];
}

/** Admin role picker with a one-line explanation of each role (ADM-01). */
export function RoleSelect({
  id,
  registration,
  error,
  exclude = [],
}: RoleSelectProps) {
  const options = ADMIN_ROLES.filter(({ code }) => !exclude.includes(code));
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-xs">
      <Label htmlFor={id}>Role</Label>
      <NativeSelect
        id={id}
        aria-describedby={[hintId, error ? errorId : null]
          .filter(Boolean)
          .join(' ')}
        aria-invalid={error ? true : undefined}
        {...registration}
      >
        {options.map(({ code, label }) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </NativeSelect>
      <ul id={hintId} className="flex flex-col gap-xs type-small text-muted">
        {options.map(({ code, label, hint }) => (
          <li key={code}>
            <span className="font-medium text-secondary">{label}:</span> {hint}
          </li>
        ))}
      </ul>
      {error && (
        <p id={errorId} className="type-small text-danger-500">
          {error}
        </p>
      )}
    </div>
  );
}
