import {
  CalendarDays,
  FlaskConical,
  type LucideIcon,
  ScrollText,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react';
import type { StatisticKey } from './types';

export const STATISTIC_ICONS: Record<StatisticKey, LucideIcon> = {
  MEMBERS: Users,
  EVENTS: CalendarDays,
  WORKSHOPS: Wrench,
  PROJECTS: FlaskConical,
  PUBLICATIONS: ScrollText,
  ACHIEVEMENTS: Trophy,
};
