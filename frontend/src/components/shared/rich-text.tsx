import { cn } from '@/lib/utils';

/**
 * Renders rich text the API sanitised on write and again on read (ADR 0012 §1). Never pass it a
 * string from anywhere else.
 */
export function RichText({
  html,
  className,
}: {
  html: string;
  className?: string;
}) {
  return (
    <div
      className={cn('rich-text', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
