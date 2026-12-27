'use client';

import type { AnyExtension, Editor } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect } from 'react';
import { cn } from '@/lib/utils';
import type { ImageUpload } from './rich-text-image-panel';
import { RichTextToolbar } from './rich-text-toolbar';

/** Only what the API keeps (ADR 0012 §1), so nothing an editor sees disappears on save. */
const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [3, 4] },
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    link: {
      openOnClick: false,
      defaultProtocol: 'https',
      protocols: ['http', 'https', 'mailto'],
      HTMLAttributes: { target: null, rel: 'noopener noreferrer' },
    },
  }),
];

export interface RichTextEditorProps {
  id: string;
  /** Id of the visible label; a contenteditable cannot be targeted by `<label for>`. */
  labelledBy: string;
  label: string;
  value: string;
  onChange: (html: string) => void;
  describedBy?: string;
  invalid?: boolean;
  /** Replaces the plain set. Decided once, when the editor appears. */
  extensions?: AnyExtension[];
  uploadImage?: ImageUpload;
  className?: string;
}

const htmlOf = (editor: Editor) => (editor.isEmpty ? '' : editor.getHTML());

/** Formatted text field on Tiptap: '' when empty, otherwise HTML the API sanitises again. */
export function RichTextEditor({
  id,
  labelledBy,
  label,
  value,
  onChange,
  describedBy,
  invalid = false,
  extensions = EXTENSIONS,
  uploadImage,
  className,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions,
    content: value,
    // The dashboard is server-rendered first; the editor starts in the browser.
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-labelledby': labelledBy,
        ...(describedBy && { 'aria-describedby': describedBy }),
        ...(invalid && { 'aria-invalid': 'true' }),
        class: cn(
          'rich-text min-h-32 px-md py-sm type-body text-primary',
          className,
        ),
      },
    },
    onUpdate: ({ editor: current }) => onChange(htmlOf(current)),
  });

  // Follow the form when it is reset to the saved text; typing never takes this path.
  useEffect(() => {
    if (editor && value !== htmlOf(editor)) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  return (
    <div
      className={cn(
        'rounded-sm border bg-surface-card',
        invalid ? 'border-danger-500' : 'border-border-strong',
      )}
    >
      <RichTextToolbar
        editor={editor}
        label={label}
        controls={id}
        uploadImage={uploadImage}
      />
      <EditorContent editor={editor} />
    </div>
  );
}
