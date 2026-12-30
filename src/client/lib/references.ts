import { BOOKS, CHAPTERS } from '../../shared/plan.ts';

/** Finds places of the Bible in running text ("1. Joh 1,7.9; 2,1f"), so each can be opened on its own. */
export type Piece = {
  text: string;
  /** Index in CHAPTERS. */
  chapter?: number;
  /** "16-18", as the Bibles on the web take it. */
  verses?: string;
  /** "auf S. 34". Without "auf" it is a page of another book that is quoted. */
  page?: number;
  /** "Buch #6" */
  nr?: number;
};

/** How books are shortened, in the order of the Bible. The first ones are the usual ones in Germany. */
const SHORT = [
  'Gen|1. Mose', 'Ex|2. Mose', 'Lev|3. Mose', 'Num|4. Mose', 'Dtn|5. Mose', 'Jos', 'Ri', 'Rut', '1. Sam', '2. Sam', '1. Kön', '2. Kön', '1. Chr', '2. Chr', 'Esr', 'Neh', 'Est', 'Hi', 'Ps|Psalm|Psalmen', 'Spr',
  'Koh|Pre|Pred', 'Hld', 'Jes', 'Jer', 'Klgl', 'Hes|Ez', 'Dan', 'Hos', 'Joel|Jo', 'Am', 'Obd|Ob', 'Jon|Jona', 'Mi', 'Nah', 'Hab', 'Zef', 'Hag', 'Sach', 'Mal',
  'Mt', 'Mk', 'Lk', 'Joh', 'Apg', 'Röm', '1. Kor', '2. Kor', 'Gal', 'Eph', 'Phil', 'Kol', '1. Thess', '2. Thess', '1. Tim', '2. Tim', 'Tit', 'Phlm', 'Hebr', 'Jak', '1. Petr', '2. Petr', '1. Joh', '2. Joh', '3. Joh', 'Jud', 'Offb',
];
const byName = new Map(SHORT.flatMap((names, book) => names.split('|').map((n) => [n, book] as const)));
const NAMES = [...byName.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace('. ', '\\. ?')).join('|');

/** "3,16-18.21f", "14", "52f", "12-50", "1,1-2,2" */
const VERSES = '\\d+[a-c]?(?:ff?\\b)?';
const PLACE = `\\d+(?:,\\s?${VERSES}(?:[-–]\\d+,${VERSES}|[-–.]${VERSES})*|[-–]\\d+(?:,${VERSES})?|ff?)?(?!\\d)`;
/** After the first place more of the same book may follow. "2. Joh" is not one of them. */
const MORE = `(?:(?:; ?| & | und |, )(?!\\d+\\. ?\\p{Lu})${PLACE}(?![\\d.]*\\p{L}))*`;
const FIND = new RegExp(`(?<![\\p{L}\\d])(${NAMES}) (${PLACE}${MORE})(?!\\p{L})|(?<=\\bauf )S\\. (\\d{1,3})(?=\\D|$)|\\bBuch #(\\d{1,2})\\b`, 'gu');
const EACH = new RegExp(PLACE, 'gu');
const MONTHS = /^\. (Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)/;

/** One place of a book: the chapter and the verses, or null when the book has no such chapter. */
function place(book: number, text: string): { chapter: number; verses?: string } | null {
  const b = BOOKS[book];
  let [, c, v] = /^(\d+)(?:,\s?(.*))?$/.exec(text) ?? [, /^\d+/.exec(text)![0], undefined];
  // "Jud 18" is a verse: the book has only one chapter.
  if (b.words.length === 1 && (v === undefined || c !== '1')) [c, v] = ['1', text];
  const n = Number(c);
  if (n < 1 || n > b.words.length) return null;
  const m = v && /^(\d+)[a-c]?(f{1,2})?(?:[-–](\d+)[a-c]?(?!,|\d))?/.exec(v);
  const verses = m ? (m[3] ? `${m[1]}-${m[3]}` : m[2] === 'f' ? `${m[1]}-${Number(m[1]) + 1}` : m[1]) : undefined;
  return { chapter: b.start + n - 1, ...(verses ? { verses } : {}) };
}

export function findReferences(text: string): Piece[] {
  const out: Piece[] = [];
  const add = (p: Piece) => {
    const last = out.at(-1);
    // Plain text in one piece.
    if (last && Object.keys(p).length === 1 && Object.keys(last).length === 1) last.text += p.text;
    else if (p.text) out.push(p);
  };
  let at = 0;
  for (const m of text.matchAll(FIND)) {
    add({ text: text.slice(at, m.index) });
    at = m.index + m[0].length;
    if (m[3]) add({ text: m[0], page: Number(m[3]) });
    else if (m[4]) add({ text: m[0], nr: Number(m[4]) });
    else {
      const book = byName.get(m[1].replace(/\. ?/, '. '))!;
      // "Am 7. August" is a date.
      if (m[1] === 'Am' && MONTHS.test(text.slice(at))) {
        add({ text: m[0] });
        continue;
      }
      let inside = 0;
      const name = m[0].length - m[2].length;
      for (const p of m[2].matchAll(EACH)) {
        const found = place(book, p[0]);
        // The name of the book belongs to the first place.
        const from = inside ? name + p.index : 0;
        if (inside) add({ text: m[0].slice(inside, from) });
        inside = name + p.index + p[0].length;
        add({ text: m[0].slice(from, inside), ...found });
      }
      add({ text: m[0].slice(inside) });
    }
  }
  add({ text: text.slice(at) });
  return out;
}

/** "Johannes 3,16-18" for whoever listens to the page. */
export const spokenPlace = (chapter: number, verses?: string) => `${BOOKS[CHAPTERS[chapter].book].name} ${CHAPTERS[chapter].chapter}${verses ? `,${verses}` : ''}`;
