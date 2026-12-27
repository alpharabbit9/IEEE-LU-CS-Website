import {
  Award,
  BadgeCheck,
  BookOpenText,
  Code2,
  FlaskConical,
  GraduationCap,
  HandHeart,
  Lightbulb,
  type LucideIcon,
  Medal,
  Presentation,
  Trophy,
} from 'lucide-react';

/** By words in the slug, so a category added later still gets a fitting icon. */
const ICONS: readonly (readonly [RegExp, LucideIcon])[] = [
  [/hackathon|programming|coding/, Code2],
  [/research|science/, FlaskConical],
  [/publication|paper/, BookOpenText],
  [/project|innovation|startup/, Lightbulb],
  [/present|speak|talk/, Presentation],
  [/scholar|academic|course/, GraduationCap],
  [/volunteer|service|leader/, HandHeart],
  [/certif/, BadgeCheck],
  [/award|honou?r/, Award],
  [/compet|contest/, Medal],
];

export function CategoryIcon({
  slug,
  className,
}: {
  slug: string;
  className: string;
}) {
  const Icon = ICONS.find(([pattern]) => pattern.test(slug))?.[1] ?? Trophy;
  return <Icon aria-hidden strokeWidth={1.5} className={className} />;
}
