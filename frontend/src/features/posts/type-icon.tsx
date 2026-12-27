import {
  BookOpenText,
  CalendarCheck,
  Code2,
  Compass,
  FlaskConical,
  Lightbulb,
  type LucideIcon,
  MessageCircle,
  PenLine,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  TECHNICAL_ARTICLE: Code2,
  PROJECT_SHOWCASE: Lightbulb,
  RESEARCH_SUMMARY: FlaskConical,
  EXPERIENCE: Compass,
  EVENT_REPORT: CalendarCheck,
  OPINION: MessageCircle,
  LEARNING_RESOURCE: BookOpenText,
};

export function PostTypeIcon({
  code,
  className,
}: {
  code: string;
  className: string;
}) {
  const Icon = ICONS[code] ?? PenLine;
  return <Icon aria-hidden strokeWidth={1.5} className={className} />;
}
