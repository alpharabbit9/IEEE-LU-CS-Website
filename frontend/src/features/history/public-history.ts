import { readOrNull } from '@/lib/list-query';
import type { HistoryYear } from './types';

/** Never cached: it names achievements, and hiding one must work at once (PRIV-05). */
export const getHistory = () =>
  readOrNull<{ years: HistoryYear[] }>('/history');
