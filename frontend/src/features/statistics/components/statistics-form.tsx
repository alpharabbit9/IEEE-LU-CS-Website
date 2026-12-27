'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useNotify } from '@/components/ui/toast';
import { settingsErrorMessage } from '@/features/settings/error-messages';
import { cn } from '@/lib/utils';
import { useSaveStatistics } from '../hooks/use-statistics';
import { STATISTIC_ICONS } from '../statistic-icons';
import type { AdminStatistics, Statistic } from '../types';

const MAX_LABEL = 40;

interface Row extends Statistic {
  isShown: boolean;
}

const toRows = ({ shown, hidden }: AdminStatistics): Row[] => [
  ...shown.map((one) => ({ ...one, isShown: true })),
  ...hidden.map((one) => ({ ...one, isShown: false })),
];

/** Which numbers, what they are called, and their order (ADM-07). The values are always counted. */
export function StatisticsForm({
  statistics,
}: {
  statistics: AdminStatistics;
}) {
  const [rows, setRows] = useState(() => toRows(statistics));
  const [tried, setTried] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [moved, setMoved] = useState('');
  const save = useSaveStatistics();
  const notify = useNotify();
  const missing = (row: Row) => tried && row.isShown && !row.label.trim();

  const edit = (key: string, next: Partial<Row>) =>
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...next } : row)),
    );
  const move = (index: number, offset: -1 | 1) => {
    const next = [...rows];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    setRows(next);
    setMoved(
      `“${rows[index].label}” is now number ${index + offset + 1} of ${rows.length}.`,
    );
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    setFormError(null);
    const shown = rows.filter(({ isShown }) => isShown);
    if (shown.some(({ label }) => !label.trim())) {
      setFormError('Every number that is shown needs a label.');
      return;
    }
    try {
      const saved = await save.mutateAsync(
        shown.map(({ key, label }) => ({ key, label: label.trim() })),
      );
      setRows(toRows(saved));
      notify('Numbers saved');
    } catch (error) {
      setFormError(settingsErrorMessage(error));
    }
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-lg">
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <span role="status" className="sr-only">
        {moved}
      </span>
      <ol className={cn(CARD, 'flex flex-col divide-y divide-border px-lg')}>
        {rows.map((row, index) => {
          const Icon = STATISTIC_ICONS[row.key];
          const id = `statistic-${row.key.toLowerCase()}`;
          return (
            <li
              key={row.key}
              className="flex flex-col gap-md py-md sm:flex-row sm:items-end"
            >
              <div className="flex flex-1 items-end gap-md">
                <span className="flex h-11 w-20 shrink-0 items-center gap-sm type-h4 text-primary tabular-nums">
                  <Icon
                    aria-hidden
                    strokeWidth={1.5}
                    className="size-5 text-primary-500"
                  />
                  {row.value}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-xs">
                  <Label htmlFor={id}>Label for {row.key.toLowerCase()}</Label>
                  <Input
                    id={id}
                    autoComplete="off"
                    maxLength={MAX_LABEL}
                    value={row.label}
                    aria-invalid={missing(row) || undefined}
                    onChange={({ target }) =>
                      edit(row.key, { label: target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex h-11 items-center justify-between gap-sm">
                <span className="flex items-center gap-sm">
                  <Switch
                    id={`${id}-shown`}
                    checked={row.isShown}
                    onCheckedChange={(isShown) => edit(row.key, { isShown })}
                  />
                  <Label htmlFor={`${id}-shown`}>
                    Show<span className="sr-only"> {row.label}</span>
                  </Label>
                </span>
                <span className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move “${row.label}” up`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp aria-hidden strokeWidth={1.5} className="size-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move “${row.label}” down`}
                    disabled={index === rows.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown
                      aria-hidden
                      strokeWidth={1.5}
                      className="size-5"
                    />
                  </Button>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <Button type="submit" loading={save.isPending} className="self-start">
        {save.isPending ? 'Saving…' : 'Save numbers'}
      </Button>
    </form>
  );
}
