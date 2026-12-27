import { FileCheck2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FILE_INPUT } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** A first look at a chosen file; the API reads its content before accepting it. */
export function fileProblem(
  file: File,
  {
    types,
    wrongType,
    maxMegabytes,
  }: { types: readonly string[]; wrongType: string; maxMegabytes: number },
): string | null {
  if (!types.includes(file.type)) return wrongType;
  return file.size > maxMegabytes * 1024 * 1024
    ? `This file is larger than ${maxMegabytes} MB.`
    : null;
}

/** One file. `undefined` leaves what is on record, `null` takes it away. */
export function FileField({
  id,
  label,
  hint,
  types,
  savedText,
  saved,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  types: readonly string[];
  savedText: string;
  /** There is already a file on record. */
  saved: boolean;
  value: File | null | undefined;
  error: string | null;
  onChange: (value: File | null | undefined) => void;
}) {
  if (saved && value === undefined) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-sm rounded-sm bg-page px-md py-sm">
        <p className="flex items-center gap-sm type-body text-primary">
          <FileCheck2 aria-hidden strokeWidth={1.5} className="size-5" />
          {savedText}
        </p>
        <Button variant="ghost" onClick={() => onChange(null)}>
          Remove or replace
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-xs">
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        type="file"
        accept={types.join(',')}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
        className={FILE_INPUT}
        onChange={({ target }) =>
          onChange(target.files?.[0] ?? (saved ? null : undefined))
        }
      />
      <p id={`${id}-hint`} className="type-small text-muted">
        {hint}
      </p>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="type-small text-danger-500"
        >
          {error}
        </p>
      )}
    </div>
  );
}
