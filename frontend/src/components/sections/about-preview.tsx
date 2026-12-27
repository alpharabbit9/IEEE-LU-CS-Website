import { Reveal } from '@/components/shared/reveal';
import { RichText } from '@/components/shared/rich-text';
import { ArrowLink } from '@/components/ui/text-link';
import type { AboutContent } from '@/features/about/types';

/** The first paragraph of the sanitised HTML the API sends, or all of it when it has none. */
export function firstParagraph(html: string): string {
  return /<p>[\s\S]*?<\/p>/.exec(html)?.[0] ?? html;
}

/** HOME-03. Left out while nobody has written an introduction. */
export function AboutPreview({ content }: { content: AboutContent }) {
  const text = content.intro ?? content.mission;
  if (!text) return null;

  return (
    <section className="page-container grid gap-lg lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-2xl">
      <h2 className="type-h1 text-primary">Who we are</h2>
      <Reveal className="flex max-w-[60ch] flex-col items-start gap-lg">
        <RichText
          html={firstParagraph(text)}
          className="type-h3 text-pretty text-primary"
        />
        <ArrowLink href="/about">
          Learn more <span className="sr-only">about the chapter</span>
        </ArrowLink>
      </Reveal>
    </section>
  );
}
