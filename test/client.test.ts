import { describe, expect, it } from 'vitest';
import { bibleLink, chapterUrl, videoFor } from '../src/client/lib/bible.ts';
import { arrange, lift, wayUp } from '../src/client/lib/climb.ts';
import { duration, firstLetter, list } from '../src/client/lib/format.ts';
import { completes, contents } from '../src/client/lib/progress.ts';
import { questionsFor, type Question } from '../src/client/lib/quiz.ts';
import { findReferences } from '../src/client/lib/references.ts';
import { searchPlan } from '../src/client/lib/search.ts';
import { boards, lengthOf, PARTS, VOLUMES } from '../src/client/lib/shelf.ts';
import janJun1 from '../src/client/scenes/jan-jun-1.ts';
import janJun2 from '../src/client/scenes/jan-jun-2.ts';
import julDec1 from '../src/client/scenes/jul-dec-1.ts';
import julDec2 from '../src/client/scenes/jul-dec-2.ts';
import { Paint } from '../src/client/scenes/kit.ts';
import { BOOKS, CHAPTERS, DAYS, monthFrom, monthNumber, parseReading, planAt, suggestedStart } from '../src/shared/plan.ts';
import { DEFAULT_PREFS } from '../src/shared/types.ts';

const START = monthNumber(2027, 1);
const at = (book: string, chapter = 1) => BOOKS[BOOKS.findIndex((b) => b.name === book)].start + chapter - 1;

describe('links into the Bible', () => {
  const server = (bibleserver: string, chapter: number) => decodeURIComponent(chapterUrl({ ...DEFAULT_PREFS, bibleserver }, chapter)!);
  const you = (youversion: string, chapter: number) => chapterUrl({ ...DEFAULT_PREFS, tool: 'youversion', youversion }, chapter);
  it('name book and chapter', () => {
    expect(server('LUT', at('1. Mose', 28))).toBe('https://www.bibleserver.com/LUT/1.Mose28');
    expect(server('EU', at('Hoheslied', 2))).toBe('https://www.bibleserver.com/EU/Hoheslied2');
    expect(you('73', at('Hiob', 3))).toBe('https://www.bible.com/de/bible/73/JOB.3.HFA');
  });
  it('avoid books a translation does not have yet', () => {
    expect(server('NGÜ', at('Hiob'))).toContain('/LUT/Hiob1');
    expect(server('NGÜ', at('Maleachi'))).toContain('/LUT/');
    for (const book of ['Ester', 'Psalm', 'Sprüche', 'Matthäus']) expect(server('NGÜ', at(book))).toContain('/NGÜ/');
    expect(you('108', at('Ester'))).toContain('/73/EST.1.HFA');
    expect(you('108', at('Markus'))).toContain('/108/MRK.1.NGU2011');
  });
  it('open the YouVersion app on Android, with the page as the way out', () => {
    const samsung = 'Mozilla/5.0 (Linux; Android 16; SM-A556B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36';
    const page = you('73', 0)!;
    const { href, target } = bibleLink(page, samsung);
    expect(href).toBe('intent://www.bible.com/bible/73/GEN.1.HFA#Intent;scheme=https;package=com.sirma.mobile.bible.android;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=https%3A%2F%2Fwww.bible.com%2Fde%2Fbible%2F73%2FGEN.1.HFA;end');
    expect(target).toBeUndefined();
    for (const agent of ['Mozilla/5.0 (Android 16; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0', 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile Safari/604.1', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/144.0.0.0 Safari/537.36']) expect(bibleLink(page, agent)).toEqual({ href: page, target: '_blank', rel: 'noopener noreferrer' });
    expect(bibleLink(chapterUrl(DEFAULT_PREFS, 0)!, samsung).href).toMatch(/^https:\/\/www\.bibleserver\.com/);
  });
  it('are missing for a Bible on paper', () => expect(chapterUrl({ ...DEFAULT_PREFS, tool: 'own' }, 0)).toBeNull());
  it('exist for every chapter, and a video for the start of most readings', () => {
    for (let c = 0; c < CHAPTERS.length; c++) expect(chapterUrl(DEFAULT_PREFS, c)).toMatch(/^https:\/\/www\.bibleserver\.com\/LUT\/[\w.%]+$/);
    expect(DAYS.filter((d) => videoFor(d)).length).toBeGreaterThan(300);
  });
});

describe('the calendar', () => {
  it('has readings from the 1st to the 15th, then free time', () => {
    expect(planAt(START, 2026, 12, 31)).toMatchObject({ month: -1, day: null, due: 0 });
    expect(planAt(START, 2027, 1, 1)).toMatchObject({ month: 0, due: 1 });
    expect(planAt(START, 2027, 1, 1).day?.title).toBe('1. Mose 1–4');
    expect(planAt(START, 2027, 2, 16)).toMatchObject({ month: 1, day: null, due: 30 });
    expect(planAt(START, 2028, 12, 15).day?.id).toBe(359);
    expect(planAt(START, 2029, 1, 1)).toMatchObject({ month: 24, day: null, due: 360 });
  });
  it('begins in any month', () => {
    const march = monthNumber(2027, 3);
    expect(monthFrom(march)).toEqual({ year: 2027, m: 3 });
    expect(monthFrom(monthNumber(2028, 12))).toEqual({ year: 2028, m: 12 });
    expect(planAt(march, 2027, 2, 28)).toMatchObject({ month: -1, day: null, due: 0 });
    expect(planAt(march, 2027, 3, 1).day?.id).toBe(0);
    expect(planAt(march, 2028, 1, 2)).toMatchObject({ month: 10, due: 152 });
    expect(planAt(march, 2029, 2, 15).day?.id).toBe(359);
    expect(planAt(march, 2029, 3, 1).month).toBe(24);
  });
  it('suggests this month in its first days, later the next', () => {
    expect(suggestedStart(2026, 12, 30)).toBe(START);
    expect(suggestedStart(2027, 1, 5)).toBe(START);
    expect(suggestedStart(2027, 1, 6)).toBe(monthNumber(2027, 2));
  });
  it('says what a month covers', () => {
    expect(contents(0).join(', ')).toMatch(/^1\. Mose 1–\d+, .*Markus/);
    expect(contents(23)).toContain('2. Johannes');
  });
});

describe('search', () => {
  const books = (q: string) => searchPlan(q).books.map((b) => BOOKS[b].name);
  const days = (q: string) => searchPlan(q).days.map((d) => d.title);
  it('offers books from the first letter on', () => {
    expect(books('r')).toEqual(['Richter', 'Rut', 'Römer']);
    expect(books('R')).toEqual(['Richter', 'Rut', 'Römer']);
    expect(books('ro')).toEqual([]);
    expect(books('kor')).toEqual(['1. Korinther', '2. Korinther']);
    expect(books('1')).toContain('1. Samuel');
    expect(books('gen')).toEqual([]);
  });
  it('finds the readings of a book or a chapter', () => {
    for (const q of ['Rö', 'ro', 'roem', 'Römer']) expect(days(q).length, q).toBeGreaterThan(3);
    expect(days('Römer 8')).toHaveLength(1);
    expect(days('roemer 8,28')).toEqual(days('Römer 8'));
    expect(days('1 mose 1')).toEqual(['1. Mose 1–4']);
    expect(days('Genesis 1')).toEqual(['1. Mose 1–4']);
    expect(days('Kor 13')).toHaveLength(2);
    expect(days('Römer 99')).toEqual([]);
  });
  it('finds nothing for anything else', () => {
    for (const q of ['', '  ', 'xyz', '12', '?']) expect(searchPlan(q), q).toMatchObject({ books: [], days: [] });
    for (const [name, first] of [['miriam', 'M'], [' ödön', 'Ö'], ['👨‍👩‍👧‍👦 Familie', '👨‍👩‍👧‍👦'], ['', '?']]) expect(firstLetter(name)).toBe(first);
    // A pasted text with very many spaces once made the page stand still.
    const from = performance.now();
    for (const q of ['1' + ' '.repeat(3000) + '1a2b', ' '.repeat(50_000) + 'x', 'Lorem ipsum 12,3 dolor. '.repeat(4000), '.'.repeat(5000), '1 . '.repeat(3000)]) searchPlan(q);
    expect(performance.now() - from).toBeLessThan(200);
    expect(days('  römer \n   8 ')).toEqual(days('Römer 8'));
  });
});

describe('what is celebrated', () => {
  it('is each month and each book exactly once, in the order of the plan', () => {
    const read = new Set<number>();
    const months: number[] = [];
    const books: number[] = [];
    let end = -1;
    for (const d of DAYS) {
      const c = completes(d.id, read);
      if (c.month !== null) months.push(c.month);
      books.push(...c.books);
      if (c.all) end = d.id;
      read.add(d.id);
    }
    expect(months).toEqual(Array.from({ length: 24 }, (_, i) => i));
    expect(books.toSorted((a, b) => a - b)).toEqual(BOOKS.map((_, i) => i));
    expect(end).toBe(359);
  });
  it('is nothing for a reading that was read already', () => {
    const all = new Set(DAYS.map((d) => d.id));
    expect(completes(14, all)).toEqual({ month: null, books: [], all: false });
  });
});

describe('the shelf', () => {
  it('holds every book in its order on every width, and no board is overfull', () => {
    expect(PARTS.flatMap(([, from, to]) => VOLUMES.slice(from, to).map((v) => v.book))).toEqual(BOOKS.map((_, i) => i));
    for (const width of [230, 288, 340, 420, 760, 1100])
      for (const [name, from, to] of PARTS) {
        const rows = boards(VOLUMES.slice(from, to), width);
        expect(rows.flat().map((v) => v.book), `${name} ${width}`).toEqual(Array.from({ length: to - from }, (_, i) => from + i));
        for (const row of rows) expect(lengthOf(row), `${name} ${width}`).toBeLessThanOrEqual(width + 1);
      }
  });
  it('has room for the title on every back', () => {
    for (const v of VOLUMES) {
      expect(v.w).toBeGreaterThanOrEqual(24);
      expect(v.h).toBeGreaterThan(v.name.length * 5.5);
    }
  });
});

describe('the way up the mountain', () => {
  const SIZES: [w: number, h: number, head: number, wide: boolean, face: number][] = [[320, 640, 250, false, 46], [390, 600, 210, false, 46], [820, 470, 40, true, 50], [1080, 470, 40, true, 50]];
  it('leads through 15 stations inside the picture, each higher than the one three before', () => {
    for (const [w, h, head, wide] of SIZES) {
      const { stations } = wayUp(w, h, head, wide);
      expect(stations).toHaveLength(16);
      for (const [i, [x, y]] of stations.entries()) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(w);
        expect(y).toBeLessThan(h);
        if (i > 3) expect(y, `${w}: ${i}`).toBeLessThan(stations[i - 3][1]);
      }
    }
  });
  it('has a place for everyone, and no name lies on a face or on another name', () => {
    for (const [w, h, head, wide, face] of SIZES)
      for (let n = 0; n < 40; n++) {
        const people = Array.from({ length: 1 + (n % 12) }, (_, i) => ({ id: `p${i}`, label: i ? `Name ${i}` : 'Du', n: (n * 7 + i * i * 3) % 16, live: i % 4 === 1 }));
        const way = wayUp(w, h, head, wide);
        const { places, labels, more } = arrange(way, people, face, 9, head, (t) => t.length * 8.4);
        expect(places.size).toBe(people.length);
        expect([...places.values()].filter((p) => p.hidden).length).toBe(more.reduce((sum, m) => sum + m.n, 0));
        const boxes = labels.map((l) => { const wide = l.text.length * 8.4; return [l.ends ? l.x - wide : l.x, l.y, l.ends ? l.x : l.x + wide, l.y + 20]; });
        const faces = people.filter((p) => !places.get(p.id)!.hidden).map((p) => { const [x, y] = way.stations[p.n]; const at = x + places.get(p.id)!.dx; return [at - face / 2, y - lift(face) - face / 2, at + face / 2, y - lift(face) + face / 2]; });
        for (const [i, a] of boxes.entries()) for (const b of [...boxes.slice(i + 1), ...faces]) expect(a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], `${w}, ${n}: ${labels[i].text}`).toBe(false);
      }
  });
});

describe('the quiz', () => {
  it('has the questions of every reading, wherever the plan puts it', async () => {
    const files = Object.values(import.meta.glob<{ reading: string; questions: Question[] }[]>('../data/quiz/*.json', { import: 'default', eager: true })).flat();
    for (const day of DAYS) expect(await questionsFor(day), day.title).toEqual(files.find((f) => f.reading.replace('Psalmen', 'Psalm') === day.title)?.questions);
  });
});

describe('the pictures of the months', () => {
  const scenes = [janJun1, julDec1, janJun2, julDec2].flat();
  it('show something that is read in their month', () => {
    scenes.forEach((s, month) => {
      const { book, from } = parseReading(s.ref)[0];
      expect(DAYS[CHAPTERS[BOOKS[book].start + from - 1].day].month, s.text).toBe(month);
    });
  });
  it('can all be drawn, small enough and without a wrong number', () => {
    expect(scenes).toHaveLength(24);
    for (const s of scenes) {
      const layers = s.draw(new Paint('test'));
      const all = layers.map((l) => l.s).join('');
      expect(all, s.text).not.toMatch(/NaN|undefined|Infinity/);
      expect(all.length, s.text).toBeLessThan(260_000);
      expect(s.ref, s.text).toMatch(/\d/);
      // What moves does so as a whole layer, and there are only a few of them.
      expect(layers.filter((l) => l.move).length, s.text).toBeLessThanOrEqual(9);
    }
  });
});

describe('places of the Bible in a text', () => {
  const found = (text: string) => findReferences(text).filter((p) => p.chapter !== undefined).map((p) => [p.text, BOOKS[CHAPTERS[p.chapter!].book].name, CHAPTERS[p.chapter!].chapter, p.verses].filter((x) => x !== undefined).join(' | '));
  it('are found one by one', () => {
    expect(found('Gott ist Licht (1. Joh 1,7.9; 2,1f).')).toEqual(['1. Joh 1,7.9 | 1. Johannes | 1 | 7', '2,1f | 1. Johannes | 2 | 1-2']);
    expect(found('Jes 52f und Ps 23')).toEqual(['Jes 52f | Jesaja | 52', 'Ps 23 | Psalm | 23']);
    expect(found('Ex 14 & 20: das Meer')).toEqual(['Ex 14 | 2. Mose | 14', '20 | 2. Mose | 20']);
    expect(found('Mt 4,23f; 8,1–17; Joh 9,1–8.18–33')).toEqual(['Mt 4,23f | Matthäus | 4 | 23-24', '8,1–17 | Matthäus | 8 | 1-17', 'Joh 9,1–8.18–33 | Johannes | 9 | 1-8']);
    expect(found('2. Joh 7; Jud 18')).toEqual(['2. Joh 7 | 2. Johannes | 1 | 7', 'Jud 18 | Judas | 1 | 18']);
  });
  it('leave everything else alone', () => {
    for (const text of ['Am 7. August 70', 'Am 26. März', '4,5 Mrd. Jahre', '1. Kor; Eph', 'Gen 77', 'Exil 3', 'S. 182, Sp. 1']) expect(findReferences(text).every((p) => Object.keys(p).length === 1), text).toBe(true);
    for (const text of ['Ps 1. Das', 'a (Jos 18,9; 24,26) b', 'auf S. 34 und Buch #6, Jos']) expect(findReferences(text).map((p) => p.text).join('')).toBe(text);
    expect(findReferences('auf S. 34, Buch #6').filter((p) => p.page || p.nr).map((p) => p.page ?? p.nr)).toEqual([34, 6]);
  });
  it('lead to the verse', () => {
    expect(decodeURIComponent(chapterUrl(DEFAULT_PREFS, at('Johannes', 3), '16-18')!)).toBe('https://www.bibleserver.com/LUT/Johannes3,16-18');
    expect(chapterUrl({ ...DEFAULT_PREFS, tool: 'youversion', youversion: '73' }, at('Johannes', 3), '16')).toBe('https://www.bible.com/de/bible/73/JHN.3.16.HFA');
  });
});

describe('words', () => {
  it('for durations', () => {
    expect(duration(40)).toBe('40 Minuten');
    expect(duration(61).replace(/\u00a0/g, ' ')).toBe('eine Stunde');
    expect(duration(203).replace(/\u00a0/g, ' ')).toBe('3 Stunden und 20 Minuten');
    expect(duration(2519).replace(/\u00a0/g, ' ')).toBe('42 Stunden');
  });
  it('for lists', () => expect(list(['Anna', 'Ben', 'Lea'])).toBe('Anna, Ben und Lea'));
});
