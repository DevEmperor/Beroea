import { bookName, BOOKS } from '../../shared/plan.ts';

/** The parts of the Bible, each with a board of its own: name, first book, the book after the last one. */
export const PARTS: [name: string, from: number, to: number][] = [
  ['Mose', 0, 5],
  ['Geschichte', 5, 17],
  ['Weisheit und Lieder', 17, 22],
  ['Propheten', 22, 39],
  ['Evangelien und Apostel\u00adgeschichte', 39, 44],
  ['Briefe und Offenbarung', 44, 66],
];

export interface Volume {
  book: number;
  name: string;
  /** In pixels. A long book is a thick one. */
  w: number;
  h: number;
  /** The tone of its cover and the one of its title. */
  cover: number;
  ink: string;
  /** Which lines it has on its back. */
  bands: number;
}

const COVERS: [cover: number, ink: string][] = [[2, 'g'], [5, '0'], [3, 'g'], [1, '5'], [4, '0'], [3, 'g'], [1, 'g'], [5, '1'], [2, '6'], [4, '0'], [3, 'g']];

export const VOLUMES: Volume[] = BOOKS.map((b, book) => {
  const name = bookName(book);
  // Always the same for each book, but without a pattern.
  const chance = ((book * 7919 + 131) % 97) / 97;
  const [cover, ink] = COVERS[book % COVERS.length];
  return {
    book,
    name,
    w: Math.round(24 + Math.sqrt(b.words.length) * 1.35),
    h: Math.round(Math.min(128, Math.max(86 + chance * 26, name.length * 5.7 + 30))),
    cover,
    ink,
    bands: Math.floor(chance * 40) % 4,
  };
});

/** Books on boards of this width. Each board is filled, but no board gets only one or two. */
export function boards(books: Volume[], width: number): Volume[][] {
  const fill = (limit: number) => {
    const rows: Volume[][] = [[]];
    let used = 0;
    for (const b of books) {
      if (used + b.w > limit && rows[rows.length - 1].length) {
        rows.push([]);
        used = 0;
      }
      rows[rows.length - 1].push(b);
      used += b.w + GAP;
    }
    return rows;
  };
  const rows = fill(width);
  for (let limit = width; rows.length > 1 && limit > width / 2; limit -= 6) {
    const better = fill(limit);
    if (better.length > rows.length) break;
    if (better[better.length - 1].length >= 4) return better;
  }
  return rows;
}
export const GAP = 1;
export const lengthOf = (books: Volume[]) => books.reduce((n, b) => n + b.w + GAP, 0);
