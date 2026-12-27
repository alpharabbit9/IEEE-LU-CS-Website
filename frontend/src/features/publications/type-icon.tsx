import {
  BookOpenText,
  FileText,
  GraduationCap,
  type LucideIcon,
  Mic,
  Presentation,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  JOURNAL: BookOpenText,
  CONFERENCE: Mic,
  POSTER: Presentation,
  THESIS: GraduationCap,
};

export function PublicationIcon({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  const Icon = ICONS[code] ?? FileText;
  return <Icon aria-hidden strokeWidth={1.5} className={className} />;
}
