/** How a module names one of its public records to another one that links to it. */
export interface RecordRef {
  title: string;
  /** Its address, or the id its entry carries on a list page. */
  key: string;
  /** Profile address of somebody it belongs to; list pages are filtered by it. */
  member: string | null;
}

/** A record in a form that links to it. */
export interface RecordOption {
  id: string;
  title: string;
  year: number;
}

export const MAX_OPTIONS = 20;

export const distinctIds = (ids: readonly (string | null)[]): string[] => [
  ...new Set(ids.filter((id) => id !== null)),
];
