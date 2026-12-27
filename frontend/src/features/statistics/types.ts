export type StatisticKey =
  | 'MEMBERS'
  | 'EVENTS'
  | 'WORKSHOPS'
  | 'PROJECTS'
  | 'PUBLICATIONS'
  | 'ACHIEVEMENTS';

/** Backend `StatisticDto`. */
export interface Statistic {
  key: StatisticKey;
  label: string;
  value: number;
}

export interface AdminStatistics {
  shown: Statistic[];
  hidden: Statistic[];
}
