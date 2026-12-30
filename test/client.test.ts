import { describe, expect, it } from 'vitest';
import { chapterUrl, videoFor } from '../src/client/lib/bible.ts';
import { duration, list } from '../src/client/lib/format.ts';
import { BOOKS, CHAPTERS, DAYS, planAt } from '../src/shared/plan.ts';
import { DEFAULT_PREFS } from '../src/shared/types.ts';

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
  it('are missing for a Bible on paper', () => expect(chapterUrl({ ...DEFAULT_PREFS, tool: 'own' }, 0)).toBeNull());
  it('exist for every chapter, and a video for the start of most readings', () => {
    for (let c = 0; c < CHAPTERS.length; c++) expect(chapterUrl(DEFAULT_PREFS, c)).toMatch(/^https:\/\/www\.bibleserver\.com\/LUT\/[\w.%]+$/);
    expect(DAYS.filter((d) => videoFor(d)).length).toBeGreaterThan(300);
  });
});

describe('the calendar', () => {
  it('has readings from the 1st to the 15th, then free time', () => {
    expect(planAt(2026, 12, 31)).toMatchObject({ month: -1, day: null, due: 0 });
    expect(planAt(2027, 1, 1)).toMatchObject({ month: 0, due: 1 });
    expect(planAt(2027, 1, 1).day?.title).toBe('1. Mose 1–4');
    expect(planAt(2027, 2, 16)).toMatchObject({ month: 1, day: null, due: 30 });
    expect(planAt(2028, 12, 15).day?.id).toBe(359);
    expect(planAt(2029, 1, 1)).toMatchObject({ month: 24, day: null, due: 360 });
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
