'use client';

import { useId, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { eventErrorMessage } from '../../error-messages';
import { useEventOptions } from '../../hooks/use-events';
import type { ParticipationRole } from '../../types';

/** The bar above a table: how many are selected, a role, and one button that uses both. */
export function RoleAction({
  count,
  hint,
  action,
  onRun,
}: {
  count: number;
  /** Shown while nothing is selected. */
  hint: string;
  action: string;
  onRun: (role: ParticipationRole) => Promise<void>;
}) {
  const id = useId();
  const roles = useEventOptions().data?.participationRoles ?? [];
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const role = roles.find((one) => one.code === code) ?? roles[0];

  const run = async () => {
    if (!role) return;
    setError(null);
    setBusy(true);
    try {
      await onRun(role);
    } catch (caught) {
      setError(eventErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-sm rounded-md border border-border bg-surface-card p-md">
      <div className="flex flex-wrap items-end gap-md">
        <p
          role="status"
          className="grow self-center type-body text-secondary tabular-nums"
        >
          {count === 0 ? hint : `${count} selected`}
        </p>
        <div className="flex flex-col gap-xs">
          <Label htmlFor={id}>Role at the event</Label>
          <NativeSelect
            id={id}
            value={role?.code ?? ''}
            onChange={({ target }) => setCode(target.value)}
          >
            {roles.map((one) => (
              <option key={one.code} value={one.code}>
                {one.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <Button onClick={run} loading={busy} disabled={count === 0 || !role}>
          {action}
        </Button>
      </div>
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </div>
  );
}
