'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FILE_INPUT, Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { imageProblem } from './image-field';

/** Stores a picture and answers with its address. */
export type ImageUpload = (file: File) => Promise<string>;

const MAX_MEGABYTES = 6;

/** Asks for a picture and for what it shows; readers who cannot see it get that text. */
export function RichTextImagePanel({
  id,
  upload,
  onAdd,
  onClose,
}: {
  id: string;
  upload: ImageUpload;
  onAdd: (image: { src: string; alt: string }) => void;
  onClose: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const add = async () => {
    const found = !file
      ? 'Choose a picture.'
      : (imageProblem(file, MAX_MEGABYTES) ??
        (alt.trim() ? null : 'Describe the picture in a few words.'));
    setProblem(found);
    if (found || !file || isSending) return;
    setIsSending(true);
    try {
      onAdd({ src: await upload(file), alt: alt.trim() });
    } catch {
      setProblem('The picture could not be stored. Try again.');
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-md border-t border-border p-md">
      <div className="grid gap-md sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-xs">
          <Label htmlFor={id}>Picture</Label>
          <input
            id={id}
            type="file"
            autoFocus
            accept="image/png,image/jpeg,image/webp"
            aria-describedby={`${id}-problem`}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className={FILE_INPUT}
          />
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor={`${id}-alt`}>What it shows</Label>
          <Input
            id={`${id}-alt`}
            value={alt}
            maxLength={200}
            autoComplete="off"
            aria-describedby={`${id}-problem`}
            onChange={(event) => setAlt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                // Inside the page's form: Enter must add the picture, not send the text.
                event.preventDefault();
                void add();
              }
            }}
          />
        </div>
      </div>
      <p
        id={`${id}-problem`}
        aria-live="polite"
        className="type-small text-danger-500 empty:hidden"
      >
        {problem}
      </p>
      <div className="flex gap-sm">
        <Button variant="secondary" loading={isSending} onClick={add}>
          {isSending ? 'Storing…' : 'Add picture'}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
