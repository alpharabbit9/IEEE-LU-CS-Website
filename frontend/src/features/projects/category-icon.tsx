import {
  BrainCircuit,
  Code2,
  Cpu,
  FlaskConical,
  Lightbulb,
  type LucideIcon,
  Rocket,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  'ai-ml': BrainCircuit,
  software: Code2,
  hardware: Cpu,
  research: FlaskConical,
  startup: Rocket,
};

export function ProjectIcon({
  category,
  className,
}: {
  category: string;
  className: string;
}) {
  const Icon = ICONS[category] ?? Lightbulb;
  return <Icon aria-hidden strokeWidth={1.5} className={className} />;
}
