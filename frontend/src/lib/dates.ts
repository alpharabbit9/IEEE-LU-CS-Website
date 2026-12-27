const DATE_TIME = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** "26 Dec 2026, 14:05", in the reader's own time zone. */
export function formatWhen(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}

const DAY = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  // A calendar day has no time zone: reading it as UTC keeps it from moving to the day before.
  timeZone: 'UTC',
});

/** "2026-12-26" → "26 December 2026". */
export function formatDay(date: string): string {
  return DAY.format(new Date(`${date}T00:00:00Z`));
}

/** Today in Bangladesh, as `<input type="date">` has it: "2026-12-27". */
export function chapterToday(): string {
  return toChapterInput(new Date().toISOString()).slice(0, 10);
}

/**
 * Events happen in Sylhet, so their times are Bangladesh time for every reader. The country has kept
 * +06:00 all year since 2010.
 */
const CHAPTER_ZONE = 'Asia/Dhaka';
const CHAPTER_OFFSET_MS = 6 * 3_600_000;

const EVENT_DAY = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: CHAPTER_ZONE,
});
const EVENT_WEEKDAY = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  timeZone: CHAPTER_ZONE,
});
const EVENT_TIME = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: CHAPTER_ZONE,
});
const EVENT_MONTH = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  timeZone: CHAPTER_ZONE,
});

export interface EventWhen {
  /** "12 January 2027", or "12 January 2027 to 13 January 2027". */
  date: string;
  /** "Tuesday", only for an event of one day. */
  weekday: string | null;
  /** "9:00 AM to 12:00 PM". */
  time: string;
  /** For a calendar tile. */
  day: string;
  month: string;
}

export function eventWhen(startAt: string, endAt: string): EventWhen {
  const [start, end] = [new Date(startAt), new Date(endAt)];
  const [first, last] = [EVENT_DAY.format(start), EVENT_DAY.format(end)];
  return {
    date: first === last ? first : `${first} to ${last}`,
    weekday: first === last ? EVENT_WEEKDAY.format(start) : null,
    time: `${EVENT_TIME.format(start)} to ${EVENT_TIME.format(end)}`,
    day: first.split(' ')[0],
    month: EVENT_MONTH.format(start),
  };
}

/** For `<input type="datetime-local">`, which knows no time zone: "2027-01-12T09:00". */
export function toChapterInput(iso: string): string {
  return new Date(new Date(iso).getTime() + CHAPTER_OFFSET_MS)
    .toISOString()
    .slice(0, 16);
}

export function fromChapterInput(value: string): string {
  return `${value}:00+06:00`;
}

/** The day of a moment in Sylhet: "26 December 2026". */
export function formatDate(iso: string): string {
  return EVENT_DAY.format(new Date(iso));
}
