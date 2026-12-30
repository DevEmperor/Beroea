import { completes } from './progress.ts';
import { openSheet } from './router.svelte.ts';
import { clearToasts } from './toasts.svelte.ts';

// A small celebration when a whole month or a whole book has been read. It starts from the tick itself, so
// nothing is celebrated again when the page is opened or when another device has read something.

/** Books that have just been finished, for the card at the bottom. */
export const finished = $state<{ books: number[] }>({ books: [] });

/** Each only once, even if the mark is taken back and set again. */
const told = new Set<string>();
let waiting = { day: -1, timer: 0 };

export function celebrate(day: number, before: Set<number>) {
  const c = completes(day, before);
  const month = c.month !== null && !told.has(`m${c.month}`) ? c.month : null;
  const books = c.books.filter((b) => !told.has(`b${b}`));
  if (month === null && !books.length) return;
  clearTimeout(waiting.timer);
  // First the tick is seen, and an open sheet has time to close.
  waiting = {
    day,
    timer: window.setTimeout(() => {
      if (month !== null) told.add(`m${month}`);
      for (const b of books) told.add(`b${b}`);
      if (month === null) {
        finished.books = books;
        return;
      }
      clearToasts();
      openSheet({ kind: 'feast', month, books, all: c.all });
    }, 700),
  };
}
/** The mark was taken back. */
export function calmDown(day: number) {
  if (waiting.day !== day) return;
  clearTimeout(waiting.timer);
  finished.books = [];
}
