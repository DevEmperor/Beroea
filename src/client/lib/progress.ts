import { BOOKS, CHAPTERS, DAYS, daysOf } from '../../shared/plan.ts';

/** All chapters of these readings. */
export const chaptersOf = (days: Iterable<number>): Set<number> => {
  const out = new Set<number>();
  for (const d of days) for (const c of DAYS[d].chapters) out.add(c);
  return out;
};

/** What a month of the plan covers, book by book: "1. Mose 1–36, Markus 1–8, Psalm 1–14" */
export function contents(month: number): string[] {
  const chapters = [...chaptersOf(daysOf(month).map((d) => d.id))].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < chapters.length; i++) {
    const from = CHAPTERS[chapters[i]];
    while (chapters[i + 1] === chapters[i] + 1 && CHAPTERS[chapters[i + 1]].book === from.book) i++;
    const to = CHAPTERS[chapters[i]];
    const book = BOOKS[from.book];
    if (book.words.length === 1) out.push(book.name);
    else out.push(`${book.name} ${from.chapter}${to.chapter > from.chapter ? `–${to.chapter}` : ''}`);
  }
  return out;
}
