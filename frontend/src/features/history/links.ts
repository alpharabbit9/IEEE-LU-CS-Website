import {
  CalendarDays,
  FlaskConical,
  type LucideIcon,
  ScrollText,
  Trophy,
  Users,
} from 'lucide-react';
import { achievementsHref } from '@/features/achievements/public-achievements';
import { projectHref, projectsHref } from '@/features/projects/public-projects';
import { publicationsHref } from '@/features/publications/public-publications';
import type { HistoryLink, LinkKind } from './types';

export const LINK_KINDS: Record<
  LinkKind,
  { label: string; icon: LucideIcon; noun: [one: string, many: string] }
> = {
  EVENT: { label: 'Event', icon: CalendarDays, noun: ['event', 'events'] },
  SESSION: {
    label: 'Committee',
    icon: Users,
    noun: ['committee', 'committees'],
  },
  PROJECT: {
    label: 'Project',
    icon: FlaskConical,
    noun: ['project', 'projects'],
  },
  ACHIEVEMENT: {
    label: 'Achievement',
    icon: Trophy,
    noun: ['achievement', 'achievements'],
  },
  PUBLICATION: {
    label: 'Publication',
    icon: ScrollText,
    noun: ['publication', 'publications'],
  },
};

/** The live record (HIS-03). What has no page of its own is found in the list of its member. */
export function linkHref({ kind, key, member }: HistoryLink): string {
  switch (kind) {
    case 'EVENT':
      return `/events/${key}`;
    case 'SESSION':
      return `/team/${key}`;
    case 'PROJECT':
      return member ? projectHref(key, member) : `${projectsHref({})}#${key}`;
    case 'PUBLICATION':
      return `${publicationsHref(member ? { author: member } : {})}#${key}`;
    case 'ACHIEVEMENT':
      return `${achievementsHref(member ? { member } : {})}#${key}`;
  }
}
