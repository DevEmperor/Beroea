import booksJson from '../../data/books.json';
import planText from '../../data/plan.txt?raw';

/** Average reading speed in words per minute, used for "about 9 minutes". */
export const WPM = 200;
export const DAYS_PER_MONTH = 15;

/**
 * The plan has 24 months without a year. Everyone chooses in which month theirs begins. Such a month is
 * kept as one number, counted from January of the year 0: January 2027 is 2027 × 12.
 */
export const monthNumber = (year: number, m: number): number => year * 12 + m - 1;
/** `m` is 1–12. */
export const monthFrom = (n: number): { year: number; m: number } => ({ year: Math.floor(n / 12), m: (n % 12) + 1 });
export const DEFAULT_START = monthNumber(2027, 1);
/** What may be chosen at all. */
export const FIRST_START = monthNumber(2020, 1);
export const LAST_START = monthNumber(2099, 12);

/** The month a plan begins in when nobody has chosen one: this one in its first days, otherwise the next. */
export const suggestedStart = (year: number, m: number, d: number): number => monthNumber(year, m) + (d <= 5 ? 0 : 1);

export interface Book {
  name: string;
  abbr: string;
  /** USFM code, used by YouVersion ("GEN"). */
  code: string;
  /** Words per chapter. */
  words: number[];
  /** Index of its first chapter in CHAPTERS. */
  start: number;
}
export interface Chapter {
  book: number;
  chapter: number;
  words: number;
  /** Position in the whole Bible from 0 to 1, measured in words. */
  from: number;
  to: number;
  /** Plan day (0–359) that reads this chapter. */
  day: number;
}
export interface PlanDay {
  /** 0–359 */
  id: number;
  /** 0–23 */
  month: number;
  /** 1–15 */
  d: number;
  /** "1. Mose 1–4", "Psalm 1–6" */
  title: string;
  parts: { book: number; from: number; to: number }[];
  chapters: number[];
  words: number;
  minutes: number;
}
export interface PlanMonth {
  /** 0–23 */
  id: number;
  theme: string;
}

export const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export const BOOKS: Book[] = [];
export const CHAPTERS: Chapter[] = [];
export const MONTHS: PlanMonth[] = [];
export const DAYS: PlanDay[] = [];
const bookByName = new Map<string, number>();

/** "2. Könige 24–25, 2. Chronik 36" → its books and chapters. */
export function parseReading(text: string): PlanDay['parts'] {
  return text.split(', ').map((part) => {
    const m = /^((?:\d\. )?[^\d]+?)(?: (\d+)(?:–(\d+))?)?$/.exec(part);
    const book = m ? bookByName.get(m[1] === 'Psalmen' ? 'Psalm' : m[1]) : undefined;
    if (!m || book === undefined) throw new Error(`Plan: cannot read "${part}"`);
    const from = Number(m[2] ?? 1);
    const to = Number(m[3] ?? m[2] ?? BOOKS[book].words.length);
    if (from < 1 || to < from || to > BOOKS[book].words.length) throw new Error(`Plan: no such chapters "${part}"`);
    return { book, from, to };
  });
}

(function build() {
  let sum = 0;
  (booksJson as [string, string, string, number[]][]).forEach(([name, abbr, code, words], i) => {
    bookByName.set(name, i);
    BOOKS.push({ name, abbr, code, words, start: CHAPTERS.length });
    words.forEach((w, c) => {
      CHAPTERS.push({ book: i, chapter: c + 1, words: w, from: sum, to: sum + w, day: -1 });
      sum += w;
    });
  });
  for (const c of CHAPTERS) {
    c.from /= sum;
    c.to /= sum;
  }
  planText
    .trim()
    .split('\n')
    .forEach((line, month) => {
      const [, theme, readings] = line.split('|');
      MONTHS.push({ id: month, theme });
      readings.split(';').forEach((text, i) => {
        const id = DAYS.length;
        const parts = parseReading(text);
        const chapters = parts.flatMap((p) => Array.from({ length: p.to - p.from + 1 }, (_, k) => BOOKS[p.book].start + p.from - 1 + k));
        for (const c of chapters) CHAPTERS[c].day = id;
        const words = chapters.reduce((a, c) => a + CHAPTERS[c].words, 0);
        DAYS.push({ id, month, d: i + 1, title: text.replace(/Psalmen/g, 'Psalm'), parts, chapters, words, minutes: Math.max(1, Math.round(words / WPM)) });
      });
    });
})();

/** The books of a reading, each once. */
export const booksOf = (day: PlanDay): number[] => [...new Set(day.parts.map((p) => p.book))];
export const daysOf = (month: number): PlanDay[] => DAYS.slice(month * DAYS_PER_MONTH, (month + 1) * DAYS_PER_MONTH);
/** Name of a whole book: "Psalmen", while a reading is "Psalm 7–12". */
export const bookName = (index: number): string => (BOOKS[index].name === 'Psalm' ? 'Psalmen' : BOOKS[index].name);
export const bookIndex = (name: string): number => bookByName.get(name) ?? -1;

export interface DayInfo {
  /** Index of the month in the plan. Below 0 before the start, above 23 after the end. */
  month: number;
  /** Day of the month, 1–31. */
  d: number;
  /** The reading of this day, or null in the free time from the 16th on (and outside the plan). */
  day: PlanDay | null;
  /** Number of readings that have been due up to and including this day. */
  due: number;
}

/** Where a calendar date stands in a plan that begins in the month `start`. `m` is 1–12. */
export function planAt(start: number, year: number, m: number, d: number): DayInfo {
  const month = monthNumber(year, m) - start;
  const inside = month >= 0 && month < MONTHS.length;
  const day = inside && d <= DAYS_PER_MONTH ? DAYS[month * DAYS_PER_MONTH + d - 1] : null;
  const due = month < 0 ? 0 : Math.min(DAYS.length, month * DAYS_PER_MONTH + Math.min(d, DAYS_PER_MONTH));
  return { month, d, day, due };
}

/** How long someone counts as reading after "Jetzt lesen": twice the reading time, 15 to 60 minutes. */
export const readingSpan = (minutes: number): number => Math.min(60, Math.max(15, Math.round(minutes * 2)));
const pad = (n: number) => String(n).padStart(2, '0');
/** "2027-02-09" */
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
