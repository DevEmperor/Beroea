import videosJson from '../../../data/videos.json';
import { BOOKS, CHAPTERS, type PlanDay } from '../../shared/plan.ts';
import type { Prefs } from '../../shared/types.ts';

/** What someone reads with. The translation is kept for each site. */
export type Tool = Pick<Prefs, 'tool' | 'bibleserver' | 'youversion'>;

export const TOOLS: Record<Prefs['tool'], { name: string; hint: string }> = {
  bibleserver: { name: 'ERF Bibleserver', hint: 'Öffnet das Kapitel auf bibleserver.com' },
  youversion: { name: 'YouVersion', hint: 'Öffnet die Bibel-App, wenn sie installiert ist' },
  own: { name: 'Eigene Bibel', hint: 'Du liest auf Papier und hakst hier ab' },
};

export const BIBLESERVER: Record<string, string> = {
  LUT: 'Luther 2017',
  ELB: 'Elberfelder Bibel',
  EU: 'Einheitsübersetzung',
  HFA: 'Hoffnung für alle',
  NGÜ: 'Neue Genfer Übersetzung',
  SLT: 'Schlachter 2000',
  ZB: 'Zürcher Bibel',
  NLB: 'Neues Leben Bibel',
  GNB: 'Gute Nachricht Bibel',
  NeÜ: 'Neue evangelistische Übersetzung',
};
export const YOUVERSION: Record<string, [abbr: string, name: string]> = {
  73: ['HFA', 'Hoffnung für alle'],
  157: ['SCH2000', 'Schlachter 2000'],
  58: ['ELB71', 'Elberfelder 1971'],
  108: ['NGU2011', 'Neue Genfer Übersetzung'],
  877: ['NBH', 'bibel.heute'],
  51: ['DELUT', 'Luther 1912'],
};

/**
 * The Neue Genfer Übersetzung is still being made. Books it lacks open in another Bible instead of an
 * error page (bibleserver.com checked on 30 December 2026: Job, Ecclesiastes, Song of Songs and the
 * prophets are missing. In YouVersion there are the New Testament and the Psalms).
 */
const lacks = {
  NGÜ: (book: number) => book === 17 || (book >= 20 && book < 39),
  108: (book: number) => book < 39 && book !== 18,
};
export const isPartial = (prefs: Tool) => (prefs.tool === 'bibleserver' && prefs.bibleserver === 'NGÜ') || (prefs.tool === 'youversion' && prefs.youversion === '108');

/** Address of a chapter in the chosen Bible, with "16-18" of these verses in it, or null for a Bible on paper. */
export function chapterUrl(prefs: Prefs, chapter: number, verses?: string): string | null {
  const c = CHAPTERS[chapter];
  const b = BOOKS[c.book];
  if (prefs.tool === 'bibleserver') {
    const t = !BIBLESERVER[prefs.bibleserver] || (prefs.bibleserver === 'NGÜ' && lacks.NGÜ(c.book)) ? 'LUT' : prefs.bibleserver;
    return `https://www.bibleserver.com/${encodeURIComponent(t)}/${encodeURIComponent(b.name.replace(' ', ''))}${c.chapter}${verses ? `%2C${verses}` : ''}`;
  }
  if (prefs.tool === 'youversion') {
    const v = !YOUVERSION[prefs.youversion] || (prefs.youversion === '108' && lacks[108](c.book)) ? '73' : prefs.youversion;
    return `https://www.bible.com/de/bible/${v}/${b.code}.${c.chapter}${verses ? `.${verses}` : ''}.${YOUVERSION[v][0]}`;
  }
  return null;
}

const YOUVERSION_APP = 'com.sirma.mobile.bible.android';
/** Firefox shows an error instead of the fallback when the app is missing, so it gets the normal address. */
const takesIntents = (agent: string) => /Android/.test(agent) && /Chrome\//.test(agent);

/**
 * What a link to a chapter needs. Browsers on Android decide by themselves whether an address goes to an app
 * or opens as a page, and Samsung Internet opens the page. An "intent" names the app, and the page is only
 * the way out when it is not installed. It stays in the same tab, or an empty one would be left behind.
 * Elsewhere (iPhones too) the normal address leads to the app where the system allows it.
 */
export function bibleLink(url: string, agent = navigator.userAgent): { href: string; target?: '_blank'; rel?: string } {
  if (!url.startsWith('https://www.bible.com/de/') || !takesIntents(agent)) return { href: url, target: '_blank', rel: 'noopener noreferrer' };
  // Without the language, as in the links the app itself shares.
  const address = url.replace('https://www.bible.com/de/', 'www.bible.com/');
  return { href: `intent://${address}#Intent;scheme=https;package=${YOUVERSION_APP};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodeURIComponent(url)};end` };
}

/** "Luther 2017 im Bibleserver" */
export function readsWith(prefs: Prefs): string {
  if (prefs.tool === 'own') return 'in deiner eigenen Bibel';
  const name = prefs.tool === 'youversion' ? YOUVERSION[prefs.youversion]?.[1] : BIBLESERVER[prefs.bibleserver];
  const where = prefs.tool === 'youversion' ? 'in YouVersion' : 'im Bibleserver';
  return name ? `${name} ${where}` : where;
}

const VIDEOS = videosJson as [book: string, upTo: number, id: string, start: number, label: string][];

/** The overview by the BibleProject that covers the beginning of this reading. */
export function videoFor(day: PlanDay): { url: string; about: string } | null {
  const { book, from } = day.parts[0];
  const v = VIDEOS.find((x) => x[0] === BOOKS[book].name && from <= x[1]);
  if (!v) return null;
  return { url: `https://www.youtube.com/watch?v=${v[2]}${v[3] ? `&t=${v[3]}s` : ''}`, about: BOOKS[book].name + (v[4] ? ` ${v[4]}` : '') };
}
