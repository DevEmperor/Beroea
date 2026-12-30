import { BOOKS } from '../../shared/plan.ts';
import { api } from './api.ts';
import { kept, keep, LIBRARY } from './keep.ts';
import { store } from './store.svelte.ts';

// Texts and pictures that are not part of the app: the server gives them to accounts for which they were opened
// (see worker/library.ts). Everything here is only loaded for them.

/** Text with <b>, <i>, <a> (a link), <f> (a note at the end) and line breaks. */
type Rich = string;
export type Item = Rich | { x: Rich; ul: Item[] };
export type Block =
  | { k: 'p' | 'by' | 'h' | 'sign'; x: Rich; c?: 1; pg?: number }
  | { k: 'ul'; items: Item[]; pg?: number }
  | { k: 'quote'; blocks: Block[]; pg?: number }
  | { k: 'img'; src: string; cap: Rich; alt: string; px: [number, number]; pg?: number }
  | { k: 'cloud'; src: string; words: string[]; w: number; h: number; pg?: number }
  | ({ k: 'time'; pg?: number } & Timeline)
  | ({ k: 'chart'; pg?: number } & Chart)
  | Section;
export interface Section {
  k: 'sec';
  key: string;
  x: Rich;
  blocks: Block[];
  pg?: number;
}
export interface Timeline {
  /** Parts of the line, from 0 to 100. The last figure: dashed. */
  line: [from: number, to: number, dashed: 0 | 1][];
  /** `loose`: without a place on the line. */
  items: { h: Rich; x: Rich; a: number; b: number; loose?: 1 }[];
  marks: { at: number; h: Rich; x: Rich }[];
}
export interface Chart {
  x: string;
  axis: [from: number, to: number, step: number];
  /** `open`: not settled. */
  rows: { h: string; id: string; a: number; b: number; x: string; open?: 1 }[];
  note: string;
}
export interface Part {
  id: string;
  kind: 'book' | 'text';
  nr?: number;
  title: string;
  short?: string;
  pages: [number, number];
  light?: number;
  minutes?: string;
  facts?: string[][];
  body: Block[];
  notes?: { k: 'fn'; n: string; pg: number; x: Rich }[];
}
/** What the overview knows of a part. */
export interface Entry {
  id: string;
  title: string;
  pages: [number, number];
  nr?: number;
  short?: string;
  light?: number;
  minutes?: number;
  lead?: string | null;
}
export interface Index {
  title: string;
  author: string;
  parts: Entry[];
  shelf: { h: string; ids: string[]; groups?: { h: string; ids: string[] }[] }[];
}
export type Cloud = { w: number; h: number; paths: [ink: string, d: string][] };
type Found = [id: string, anchor: string, heading: string, text: string];

const jobs = new Map<string, Promise<unknown>>();
function load<T>(id: string): Promise<T> {
  const v = store.me?.library?.v ?? '';
  const key = `${id}?v=${v}`;
  let job = jobs.get(key) as Promise<T> | undefined;
  if (!job) {
    job = api<T>(`library/${key}`);
    jobs.set(key, job);
    // Without a connection there is none. The next one who asks tries again.
    job.catch(() => jobs.delete(key));
  }
  return job;
}

/** The index once it is there, for links from one part to another. */
let index = $state.raw<Index | null>(null);
export const theIndex = () => index;
export const loadIndex = async () => (index = await load<Index>('index'));
export const loadPart = (id: string) => load<Part>(id);
export const loadCloud = (id: string) => load<Cloud>(`cloud/${id}`);
export const imageUrl = (name: string, small = false) => `/api/library/img/${name}${small ? '-s' : ''}?v=${store.me?.library?.v ?? ''}`;

/** The part about a book of the Bible (index in BOOKS). */
export const idOfBook = (book: number) => BOOKS[book].code.toLowerCase();
export const entry = (id: string) => index?.parts.find((p) => p.id === id);
export const partOnPage = (page: number) => index?.parts.find((p) => page >= p.pages[0] && page <= p.pages[1]);

/** Without tags, as for a list. */
export const plain = (x: Rich) => x.replace(/<f>.*?<\/f>|<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\n/g, ' ');

/** The sections of a part with their place in the page. A second one of a kind is called "facts-2". */
export function sections(part: Part): (Section & { anchor: string })[] {
  const seen: Record<string, number> = {};
  return part.body.filter((b) => b.k === 'sec').map((s) => ({ ...s, anchor: (seen[s.key] = (seen[s.key] ?? 0) + 1) > 1 ? `${s.key}-${seen[s.key]}` : s.key }));
}

/** Where someone stopped reading. */
export interface Place {
  id: string;
  anchor: string;
  heading: string;
}
export function lastPlace(): Place | null {
  const p = kept(LIBRARY) as Partial<Place> | null;
  return p && typeof p.id === 'string' && typeof p.anchor === 'string' && typeof p.heading === 'string' ? (p as Place) : null;
}
export const rememberPlace = (p: Place) => keep(LIBRARY, p);

/** As it is compared: without accents and with every kind of dash and quotation mark alike. */
const fold = (s: string) =>
  s
    .toLocaleLowerCase('de')
    .replace(/[–−]/g, '-')
    .replace(/[„“”»«‚‘’]/g, "'");

export interface Hit {
  id: string;
  anchor: string;
  heading: string;
  before: string;
  match: string;
  after: string;
}
/** Every section that holds all the words. The first word shows where. */
export async function searchLibrary(typed: string, limit = 60): Promise<{ hits: Hit[]; more: boolean }> {
  const words = fold(typed).split(/\s+/).filter(Boolean).slice(0, 8);
  if (!words.length) return { hits: [], more: false };
  const { entries } = await load<{ entries: Found[] }>('search');
  const whole = words.join(' ');
  const hits: (Hit & { exact: boolean })[] = [];
  for (const [id, anchor, heading, text] of entries) {
    const t = fold(text);
    if (!words.every((w) => t.includes(w))) continue;
    const exact = t.includes(whole);
    const at = exact ? t.indexOf(whole) : t.indexOf(words[0]);
    const length = exact ? whole.length : words[0].length;
    // A piece of the text around it, made of whole words.
    const from = at > 50 ? text.lastIndexOf(' ', at - 50) + 1 : 0;
    const end = at + length;
    const to = end + 110 < text.length ? Math.max(end, text.lastIndexOf(' ', end + 110)) : text.length;
    hits.push({ id, anchor, heading, exact, before: (from ? '… ' : '') + text.slice(from, at), match: text.slice(at, end), after: text.slice(end, to) + (to < text.length ? ' …' : '') });
  }
  // What stands there word for word comes first, otherwise in the order of the pages.
  hits.sort((a, b) => Number(b.exact) - Number(a.exact));
  return { hits: hits.slice(0, limit), more: hits.length > limit };
}
