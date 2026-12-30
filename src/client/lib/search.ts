import { BOOKS, CHAPTERS, DAYS, type PlanDay } from '../../shared/plan.ts';

const bare = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[.\s]+/g, '');
const plain = (s: string) => bare(s.toLowerCase());
/** "Römer" is also found as "roemer". */
const spelled = (s: string) => bare(s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'));

/** Other names people type. */
const ALIASES: Record<string, string> = {
  genesis: '1mose', gen: '1mose', exodus: '2mose', ex: '2mose', levitikus: '3mose', lev: '3mose', numeri: '4mose', num: '4mose', deuteronomium: '5mose', dtn: '5mose',
  psalmen: 'psalm', apg: 'apostelgeschichte', apostel: 'apostelgeschichte', offb: 'offenbarung', koh: 'prediger', kohelet: 'prediger', hohelied: 'hoheslied', hoheslied: 'hoheslied',
  hld: 'hoheslied', ijob: 'hiob', job: 'hiob', jona: 'jona', esr: 'esra', ezechiel: 'hesekiel', ez: 'hesekiel', phm: 'philemon', phil: 'philipper', joh: 'johannes', matt: 'matthaus',
};

function booksFor(name: string): number[] {
  const wanted = ALIASES[plain(name)] ?? plain(name);
  if (!wanted) return [];
  const exact = BOOKS.findIndex((b) => [plain(b.name), spelled(b.name), plain(b.abbr)].includes(wanted));
  if (exact >= 0) return [exact];
  // "kor" finds both letters to the Corinthians, "gene" the first book of Moses.
  const others = new Set(Object.entries(ALIASES).filter(([a]) => a.startsWith(wanted)).map(([, b]) => b));
  return BOOKS.flatMap((b, i) => {
    const names = [plain(b.name), spelled(b.name)];
    return names.some((n) => n.startsWith(wanted) || n.replace(/^\d/, '').startsWith(wanted)) || others.has(names[0]) ? [i] : [];
  });
}

/**
 * "r" → the books that begin so, to choose from. As soon as only one is left ("röm"), or a chapter is named
 * ("kor 13"), the readings that contain it.
 */
export function searchPlan(typed: string): { books: number[]; days: PlanDay[] } {
  // Only single spaces and no more than a reference needs: with thousands of spaces the expression below would
  // try so many ways to divide them that the page stands still.
  const query = typed.replace(/\s+/g, ' ').trim().slice(0, 60);
  const m = /^\s*(\d?\s*\.?\s*[^\d]*?)\s*(\d+)?\s*(?:[,:.-].*)?$/.exec(query);
  // "1" is the beginning of "1. Mose", not a chapter.
  const named = /\p{L}/u.test(m?.[1] ?? '');
  const books = booksFor(named ? m![1] : query);
  const chapter = named && m![2] ? Number(m![2]) : null;
  if (chapter === null && books.length > 1) return { books, days: [] };
  const days = new Set<number>();
  for (const i of books) {
    const b = BOOKS[i];
    if (chapter === null) for (let c = 0; c < b.words.length; c++) days.add(CHAPTERS[b.start + c].day);
    else if (chapter >= 1 && chapter <= b.words.length) days.add(CHAPTERS[b.start + chapter - 1].day);
  }
  return { books: [], days: [...days].sort((a, b) => a - b).map((d) => DAYS[d]) };
}
