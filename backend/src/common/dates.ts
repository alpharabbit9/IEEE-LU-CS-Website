/** Calendar dates: `date` columns are read and written as UTC midnights. */
const CHAPTER_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dhaka',
});

/** Today's date where the chapter is, as the UTC midnight a `date` column is read back as. */
export function chapterToday(now: Date = new Date()): Date {
  return fromDateText(CHAPTER_DATE.format(now));
}

/** `YYYY-MM-DD` ↔ a `date` column. */
export function fromDateText(text: string): Date {
  return new Date(`${text}T00:00:00.000Z`);
}

export function toDateText(date: Date | null): string | null {
  return date === null ? null : date.toISOString().slice(0, 10);
}

/** Dhaka keeps UTC+6 all year, so a chapter year is a fixed interval. */
const CHAPTER_OFFSET = '+06:00';

/** The calendar year an instant falls in where the chapter is. */
export function chapterYear(instant: Date): number {
  return Number(CHAPTER_DATE.format(instant).slice(0, 4));
}

/** From the first instant of a year to the first of the next, where the chapter is. */
export function chapterYearRange(year: number): { gte: Date; lt: Date } {
  return {
    gte: new Date(`${year}-01-01T00:00:00${CHAPTER_OFFSET}`),
    lt: new Date(`${year + 1}-01-01T00:00:00${CHAPTER_OFFSET}`),
  };
}
