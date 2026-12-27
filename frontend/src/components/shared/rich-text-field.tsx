'use client';

import { RichTextEditor } from './rich-text-editor';

/** `FormField` for formatted text: visible label, hint and error around the editor. */
export function RichTextField({
  id,
  label,
  hint,
  error,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (html: string) => void;
}) {
  const hintId = hint && `${id}-hint`;
  const errorId = error && `${id}-error`;
  return (
    <div className="flex flex-col gap-xs">
      <span id={`${id}-label`} className="type-body font-medium text-primary">
        {label}
      </span>
      <RichTextEditor
        id={id}
        labelledBy={`${id}-label`}
        label={label}
        describedBy={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        invalid={Boolean(error)}
        value={value}
        onChange={onChange}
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
