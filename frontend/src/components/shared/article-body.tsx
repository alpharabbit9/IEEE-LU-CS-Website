import { RichText } from './rich-text';

/**
 * An article the API sanitised (ADR 0032 §3), prepared for the page around it: its headings follow
 * the title, long code can be scrolled with the keyboard, and pictures load when they come near.
 * Text cannot be hit by these replacements, because a "<" that is meant as text arrives escaped.
 */
export function ArticleBody({
  html,
  className = '',
}: {
  html: string;
  className?: string;
}) {
  const prepared = html
    .replace(/<(\/?)h3>/g, '<$1h2>')
    .replace(/<(\/?)h4>/g, '<$1h3>')
    .replaceAll('<pre>', '<pre tabindex="0">')
    .replaceAll('<img ', '<img loading="lazy" decoding="async" ');
  return <RichText html={prepared} className={`article-body ${className}`} />;
}
