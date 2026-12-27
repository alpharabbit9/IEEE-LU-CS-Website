import {
  BookOpen,
  BriefcaseBusiness,
  CodeXml,
  HeartHandshake,
  Laptop,
  type LucideIcon,
  Microscope,
  Network,
  Presentation,
  Shapes,
  Trophy,
} from 'lucide-react';
import { Reveal } from '@/components/shared/reveal';
import { CARD } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { AboutActivity } from '../types';

const ICONS: Record<string, LucideIcon> = {
  'technical-workshops': Laptop,
  seminars: Presentation,
  competitions: Trophy,
  hackathons: CodeXml,
  research: Microscope,
  publications: BookOpen,
  'community-activities': HeartHandshake,
  networking: Network,
  'professional-development': BriefcaseBusiness,
};

export const activityIcon = (key: string): LucideIcon => ICONS[key] ?? Shapes;

/** The nine "What We Do" cards (ABT-03). Not links, so hover colours them but never lifts them. */
export function ActivityCards({ activities }: { activities: AboutActivity[] }) {
  return (
    <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
      {activities.map(({ key, title, description }, index) => {
        const Icon = activityIcon(key);
        return (
          <Reveal as="li" key={key} index={index % 3} className="flex">
            <div
              className={cn(
                CARD,
                'group relative flex flex-1 flex-col gap-sm overflow-hidden p-lg',
              )}
            >
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary-500 transition-[scale] duration-slow ease-out group-hover:scale-x-100"
              />
              <span
                aria-hidden
                className="inline-flex size-12 items-center justify-center rounded-md bg-primary-50 text-on-primary transition-colors duration-base group-hover:bg-primary-500"
              >
                <Icon strokeWidth={1.5} className="size-6" />
              </span>
              <h3 className="mt-sm type-h4 text-primary">{title}</h3>
              {description && (
                <p className="type-body text-pretty text-secondary">
                  {description}
                </p>
              )}
            </div>
          </Reveal>
        );
      })}
    </ul>
  );
}
