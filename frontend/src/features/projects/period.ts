const MONTH = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const month = (date: string) => MONTH.format(new Date(`${date}T00:00:00Z`));

/** "March 2025 to June 2025", "Since March 2025", "June 2025". */
export function projectPeriod({
  startedAt,
  completedAt,
}: {
  startedAt: string | null;
  completedAt: string | null;
}): string {
  if (!completedAt) return startedAt ? `Since ${month(startedAt)}` : '';
  const end = month(completedAt);
  const start = startedAt && month(startedAt);
  return start && start !== end ? `${start} to ${end}` : end;
}
