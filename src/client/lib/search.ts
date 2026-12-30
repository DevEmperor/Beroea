import { BOOKS, CHAPTERS, DAYS, type PlanDay } from '../../shared/plan.ts';

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[.\s]+/g, '');

/** Other names people type. */
const ALIASES: Record<string, string> = {
  genesis: '1mose', gen: '1mose', exodus: '2mose', ex: '2mose', levitikus: '3mose', lev: '3mose', numeri: '4mose', num: '4mose', deuteronomium: '5mose', dtn: '5mose',
  psalmen: 'psalm', apg: 'apostelgeschichte', apostel: 'apostelgeschichte', offb: 'offenbarung', koh: 'prediger', kohelet: 'prediger', hohelied: 'hoheslied', hoheslied: 'hoheslied',
  hld: 'hoheslied', ijob: 'hiob', job: 'hiob', jona: 'jona', esr: 'esra', ezechiel: 'hesekiel', ez: 'hesekiel', phm: 'philemon', phil: 'philipper', joh: 'johannes', matt: 'matthaus',
};

/** "Röm 8", "1. kor 13", "hiob" → the readings that contain it. */
export function findReadings(query: string): PlanDay[] {
  const m = /^\s*(\d?\s*\.?\s*[^\d]*?)\s*(\d+)?\s*(?:[,:.-].*)?$/.exec(query);
  const name = plain(m?.[1] ?? '');
  if (!name || (name.length < 2 && !/^\d/.test(name))) return [];
  const chapter = m?.[2] ? Number(m[2]) : null;
  const wanted = ALIASES[name] ?? name;
  const exact = BOOKS.findIndex((b) => plain(b.name) === wanted || plain(b.abbr) === wanted);
  const books = exact >= 0 ? [exact] : BOOKS.flatMap((b, i) => (plain(b.name).startsWith(wanted) || plain(b.name).replace(/^\d/, '').startsWith(wanted) ? [i] : []));
  const days = new Set<number>();
  for (const i of books) {
    const b = BOOKS[i];
    if (chapter === null) for (let c = 0; c < b.words.length; c++) days.add(CHAPTERS[b.start + c].day);
    else if (chapter >= 1 && chapter <= b.words.length) days.add(CHAPTERS[b.start + chapter - 1].day);
  }
  return [...days].sort((a, b) => a - b).map((d) => DAYS[d]);
}
