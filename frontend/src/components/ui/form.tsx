import type { ComponentProps } from 'react';
import { Input } from './input';
import { Label } from './label';
import { Textarea } from './textarea';

export interface FormFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  /** Also the input id, so the label, hint and error can point at it. */
  name: string;
  label: string;
  hint?: string;
  error?: string;
}

/**
 * Label + input + hint + inline error (design.md §9), wired for assistive technology: the input
 * names its hint and error through aria-describedby and reports aria-invalid. Spread React Hook
 * Form's `register(name)` into it.
 */
export function FormField({
  name,
  label,
  hint,
  error,
  className,
  ...inputProps
}: FormFieldProps) {
  const hintId = hint ? `${name}-hint` : undefined;
  const errorId = error ? `${name}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className ?? 'flex flex-col gap-xs'}>
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {hint && (
        <p id={hintId} className="type-small text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="type-small text-danger-500">
          {error}
        </p>
      )}
    </div>
  );
}

export interface TextareaFieldProps extends Omit<
  ComponentProps<'textarea'>,
  'id'
> {
  name: string;
  label: string;
  hint?: string;
  error?: string;
}

/** `FormField` for longer text. */
export function TextareaField({
  name,
  label,
  hint,
  error,
  ...textareaProps
}: TextareaFieldProps) {
  const hintId = hint ? `${name}-hint` : undefined;
  const errorId = error ? `${name}-error` : undefined;
  return (
    <div className="flex flex-col gap-xs">
      <Label htmlFor={name}>{label}</Label>
      <Textarea
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [hintId, errorId].filter(Boolean).join(' ') || undefined
        }
        {...textareaProps}
      />
      {hint && (
        <p id={hintId} className="type-small text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="type-small text-danger-500">
          {error}
        </p>
      )}
    </div>
  );
}
