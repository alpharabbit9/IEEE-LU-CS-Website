import type { ReactNode } from 'react';
import { Reveal } from './reveal';

/** One titled part of a public record page, such as an event or a profile. */
export function ContentSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Reveal as="section" className="flex flex-col gap-lg">
      <h2 className="type-h2 text-primary">{title}</h2>
      {children}
    </Reveal>
  );
}
