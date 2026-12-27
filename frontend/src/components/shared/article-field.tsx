'use client';

import Image from '@tiptap/extension-image';
import StarterKit from '@tiptap/starter-kit';
import { RichTextEditor } from './rich-text-editor';
import type { ImageUpload } from './rich-text-image-panel';

/** Only what the API keeps in an article (ADR 0032 §3). */
const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [3, 4] },
    strike: false,
    underline: false,
    link: {
      openOnClick: false,
      defaultProtocol: 'https',
      protocols: ['http', 'https', 'mailto'],
      HTMLAttributes: { target: null, rel: 'noopener noreferrer' },
    },
  }),
  Image,
];

export interface ArticleFieldProps {
  id: string;
  label: string;
  error?: string;
  value: string;
  onChange: (html: string) => void;
  uploadImage: ImageUpload;
}

/** The writing surface of a post. Loaded on demand: see `features/posts/components/post-fields`. */
export default function ArticleField({
  id,
  label,
  error,
  value,
  onChange,
  uploadImage,
}: ArticleFieldProps) {
  return (
    <div className="flex flex-col gap-xs">
      <span id={`${id}-label`} className="type-body font-medium text-primary">
        {label}
      </span>
      <RichTextEditor
        id={id}
        labelledBy={`${id}-label`}
        label={label}
        describedBy={error && `${id}-error`}
        invalid={Boolean(error)}
        value={value}
        onChange={onChange}
        extensions={EXTENSIONS}
        uploadImage={uploadImage}
        className="article-body min-h-96 py-md"
      />
      {error && (
        <p id={`${id}-error`} className="type-small text-danger-500">
          {error}
        </p>
      )}
    </div>
  );
}
