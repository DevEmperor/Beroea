import { describe, expect, it } from 'vitest';
import { bibleLink, chapterUrl, videoFor } from '../src/client/lib/bible.ts';
import { duration, list } from '../src/client/lib/format.ts';
import { contents } from '../src/client/lib/progress.ts';
import { searchPlan } from '../src/client/lib/search.ts';
import { BOOKS, CHAPTERS, DAYS, monthFrom, monthNumber, planAt, suggestedStart } from '../src/shared/plan.ts';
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
