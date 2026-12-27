'use client';

import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import {
  Bold,
  Code,
  Heading3,
  Heading4,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  type LucideIcon,
  Quote,
  Redo2,
  SquareCode,
  Undo2,
} from 'lucide-react';
import { type KeyboardEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { type ImageUpload, RichTextImagePanel } from './rich-text-image-panel';

interface Tool {
  name: string;
  icon: LucideIcon;
  run: (editor: Editor) => void;
  /** Omitted for one-off actions (undo, redo), which are not toggles. */
  isActive?: (editor: Editor) => boolean;
  isDisabled?: (editor: Editor) => boolean;
}

const TOOLS: readonly Tool[] = [
  {
    name: 'Bold',
    icon: Bold,
    run: (e) => e.chain().focus().toggleBold().run(),
    isActive: (e) => e.isActive('bold'),
  },
  {
    name: 'Italic',
    icon: Italic,
    run: (e) => e.chain().focus().toggleItalic().run(),
    isActive: (e) => e.isActive('italic'),
  },
  {
    name: 'Heading',
    icon: Heading3,
    run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    isActive: (e) => e.isActive('heading', { level: 3 }),
  },
  {
    name: 'Small heading',
    icon: Heading4,
    run: (e) => e.chain().focus().toggleHeading({ level: 4 }).run(),
    isActive: (e) => e.isActive('heading', { level: 4 }),
  },
  {
    name: 'Bulleted list',
    icon: List,
    run: (e) => e.chain().focus().toggleBulletList().run(),
    isActive: (e) => e.isActive('bulletList'),
  },
  {
    name: 'Numbered list',
    icon: ListOrdered,
    run: (e) => e.chain().focus().toggleOrderedList().run(),
    isActive: (e) => e.isActive('orderedList'),
  },
  {
    name: 'Quote',
    icon: Quote,
    run: (e) => e.chain().focus().toggleBlockquote().run(),
    isActive: (e) => e.isActive('blockquote'),
  },
  {
    name: 'Undo',
    icon: Undo2,
    run: (e) => e.chain().focus().undo().run(),
    isDisabled: (e) => !e.can().undo(),
  },
  {
    name: 'Redo',
    icon: Redo2,
    run: (e) => e.chain().focus().redo().run(),
    isDisabled: (e) => !e.can().redo(),
  },
];

/** What an article may hold on top of formatted text (POST-02). */
const ARTICLE_TOOLS: readonly Tool[] = [
  ...TOOLS.slice(0, -2),
  {
    name: 'Code',
    icon: Code,
    run: (e) => e.chain().focus().toggleCode().run(),
    isActive: (e) => e.isActive('code'),
  },
  {
    name: 'Code block',
    icon: SquareCode,
    run: (e) => e.chain().focus().toggleCodeBlock().run(),
    isActive: (e) => e.isActive('codeBlock'),
  },
  ...TOOLS.slice(-2),
];

const BUTTON =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-sm text-secondary transition-colors duration-fast hover:bg-page hover:text-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-pressed:bg-primary-50 aria-pressed:text-on-primary';

/** "ieee.org" becomes https://ieee.org; anything that is not a web or mail link is refused. */
export function normaliseLink(input: string): string | null {
  const text = input.trim();
  if (text === '' || /\s/.test(text)) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(text)
    ? text
    : text.includes('@')
      ? `mailto:${text}`
      : `https://${text}`;
  try {
    const { protocol, href } = new URL(candidate);
    return ['http:', 'https:', 'mailto:'].includes(protocol) ? href : null;
  } catch {
    return null;
  }
}

interface RichTextToolbarProps {
  editor: Editor | null;
  label: string;
  /** Id of the editing area. */
  controls: string;
  /** Makes it the toolbar of an article: with code, and pictures stored through this. */
  uploadImage?: ImageUpload;
}

/**
 * ARIA toolbar: one Tab stop, arrow keys move between the buttons, so six editors on a page do not
 * put sixty stops in the way of a keyboard user.
 */
export function RichTextToolbar({
  editor,
  label,
  controls,
  uploadImage,
}: RichTextToolbarProps) {
  const tools = uploadImage ? ARTICLE_TOOLS : TOOLS;
  const bar = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [link, setLink] = useState<string | null>(null);
  const [linkError, setLinkError] = useState(false);
  const [isAddingImage, setIsAddingImage] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      active: tools.map((tool) => (e ? (tool.isActive?.(e) ?? null) : null)),
      disabled: tools.map((tool) =>
        e ? (tool.isDisabled?.(e) ?? false) : true,
      ),
      isLink: e?.isActive('link') ?? false,
    }),
  });

  const onKeyDown = (event: KeyboardEvent) => {
    const count = tools.length + (uploadImage ? 2 : 1);
    const next = {
      ArrowRight: (current + 1) % count,
      ArrowLeft: (current - 1 + count) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setCurrent(next);
    bar.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  };

  const closeLink = () => {
    setLink(null);
    setLinkError(false);
  };

  const applyLink = () => {
    if (!editor || link === null) return;
    const href = normaliseLink(link);
    if (!href) {
      setLinkError(true);
      return;
    }
    const chain = editor.chain().focus().extendMarkRange('link');
    if (editor.state.selection.empty && !editor.isActive('link')) {
      // Nothing selected: the address itself becomes the linked text.
      chain
        .insertContent({
          type: 'text',
          text: link.trim(),
          marks: [{ type: 'link', attrs: { href } }],
        })
        .run();
    } else {
      chain.setLink({ href }).run();
    }
    closeLink();
  };

  const linkId = `${controls}-link`;
  return (
    <div className="border-b border-border">
      <div
        ref={bar}
        role="toolbar"
        aria-label={`Formatting: ${label}`}
        aria-controls={controls}
        onKeyDown={onKeyDown}
        className="flex flex-wrap gap-px p-xs"
      >
        {tools.map(({ name, icon: Icon, run }, index) => {
          const active = state?.active[index] ?? null;
          const disabled = state?.disabled[index] ?? true;
          return (
            <button
              key={name}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={active ?? undefined}
              aria-disabled={disabled || undefined}
              tabIndex={index === current ? 0 : -1}
              onFocus={() => setCurrent(index)}
              onClick={() => editor && !disabled && run(editor)}
              className={BUTTON}
            >
              <Icon aria-hidden strokeWidth={1.5} className="size-5" />
            </button>
          );
        })}
        <button
          type="button"
          title="Link"
          aria-label="Link"
          aria-pressed={state?.isLink ?? false}
          aria-expanded={link !== null}
          tabIndex={current === tools.length ? 0 : -1}
          onFocus={() => setCurrent(tools.length)}
          onClick={() =>
            link === null
              ? setLink(String(editor?.getAttributes('link').href ?? ''))
              : closeLink()
          }
          className={BUTTON}
        >
          <LinkIcon aria-hidden strokeWidth={1.5} className="size-5" />
        </button>
        {uploadImage && (
          <button
            type="button"
            title="Picture"
            aria-label="Picture"
            aria-expanded={isAddingImage}
            tabIndex={current === tools.length + 1 ? 0 : -1}
            onFocus={() => setCurrent(tools.length + 1)}
            onClick={() => setIsAddingImage((open) => !open)}
            className={BUTTON}
          >
            <ImagePlus aria-hidden strokeWidth={1.5} className="size-5" />
          </button>
        )}
      </div>

      {uploadImage && isAddingImage && (
        <RichTextImagePanel
          id={`${controls}-image`}
          upload={uploadImage}
          onClose={() => setIsAddingImage(false)}
          onAdd={(image) => {
            editor
              ?.chain()
              .focus()
              .insertContent([
                { type: 'image', attrs: image },
                { type: 'paragraph' },
              ])
              .run();
            setIsAddingImage(false);
          }}
        />
      )}

      {link !== null && (
        <div className="flex flex-col gap-sm border-t border-border p-sm">
          <Label htmlFor={linkId}>Link address</Label>
          <div className="flex flex-col gap-sm sm:flex-row">
            <Input
              id={linkId}
              autoFocus
              inputMode="url"
              placeholder="https://"
              value={link}
              aria-invalid={linkError || undefined}
              aria-describedby={linkError ? `${linkId}-error` : undefined}
              onChange={(event) => setLink(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  // Inside the page's form: Enter must add the link, not save the page.
                  event.preventDefault();
                  applyLink();
                }
                if (event.key === 'Escape') {
                  closeLink();
                  editor?.commands.focus();
                }
              }}
            />
            <div className="flex gap-sm">
              <Button variant="secondary" onClick={applyLink}>
                {state?.isLink ? 'Update' : 'Add link'}
              </Button>
              {state?.isLink && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    editor
                      ?.chain()
                      .focus()
                      .extendMarkRange('link')
                      .unsetLink()
                      .run();
                    closeLink();
                  }}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
          <p
            id={`${linkId}-error`}
            aria-live="polite"
            className={cn(
              'type-small text-danger-500',
              !linkError && 'sr-only',
            )}
          >
            {linkError && 'Enter a web address or an email address.'}
          </p>
        </div>
      )}
    </div>
  );
}
