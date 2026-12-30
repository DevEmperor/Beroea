// Is this what it should be? Asked of everything that comes from the browser's storage or from the network,
// where a hotel's sign-in page may answer instead of the server. The views can then rely on it.
import { cleanPrefs, int } from '../../shared/clean.ts';
import { BOOKS, DAYS } from '../../shared/plan.ts';
import type { Group, Me, Member, OwnBook, Prefs, QuizResult, Reading, State, Tick } from '../../shared/types.ts';

type Dict = Record<string, unknown>;
export const object = (v: unknown): v is Dict => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string';
const number = (v: unknown): v is number => Number.isFinite(v);
export const isColor = (v: unknown): v is string => text(v) && /^#[0-9a-f]{6}$/i.test(v);
const isDay = (v: unknown): v is number => int(v, 0, DAYS.length - 1);
const none = (v: unknown): v is null | undefined => v === null || v === undefined;
const all = <T>(v: unknown, ok: (x: unknown) => x is T): T[] => (Array.isArray(v) ? v.filter(ok) : []);

const isTick = (t: unknown): t is Tick => Array.isArray(t) && isDay(t[0]) && (t[1] === 0 || t[1] === 1) && number(t[2]) && text(t[3]);
const isQuiz = (q: unknown): q is QuizResult => Array.isArray(q) && isDay(q[0]) && number(q[1]) && number(q[2]) && number(q[3]);
const isOwn = (o: unknown): o is OwnBook => object(o) && text(o.id) && text(o.title) && number(o.total) && number(o.read) && number(o.at) && number(o.created) && (o.book === null || int(o.book, 0, BOOKS.length - 1));
const isReading = (r: unknown): r is Reading => object(r) && (r.day === null || isDay(r.day)) && text(r.label) && number(r.from) && number(r.until);
const isMember = (m: unknown): m is Member =>
  object(m) && text(m.id) && text(m.name) && isColor(m.color) && text(m.bits) && (none(m.start) || number(m.start)) && Array.isArray(m.quiz) && (none(m.reading) || isReading(m.reading));
const isGroup = (g: unknown): g is Group => object(g) && text(g.id) && text(g.name) && Array.isArray(g.members) && g.members.every(isMember);
export const isMe = (m: unknown): m is Me => object(m) && text(m.id) && text(m.email) && text(m.name) && isColor(m.color) && object(m.notify);

/**
 * The state of the account, or null when that is something else. A damaged part of what was kept is left out,
 * the server still has it. Its own answer has to be complete (`whole`), otherwise something would seem gone.
 */
export function soundState(v: unknown, whole = false): State | null {
  if (!object(v) || !isMe(v.me)) return null;
  if (whole && !(object(v.prefs) && [v.ticks, v.own, v.quiz, v.groups].every(Array.isArray))) return null;
  return {
    me: v.me,
    prefs: cleanPrefs(v.prefs as Partial<Prefs>),
    prefsAt: number(v.prefsAt) ? v.prefsAt : 0,
    ticks: all(v.ticks, isTick),
    own: all(v.own, isOwn),
    quiz: all(v.quiz, isQuiz),
    reading: isReading(v.reading) ? v.reading : null,
    groups: all(v.groups, isGroup),
    now: number(v.now) ? v.now : Date.now(),
    version: text(v.version) ? v.version : '',
    vapid: text(v.vapid) ? v.vapid : '',
  };
}

export interface Outbox {
  ticks: Tick[];
  own: OwnBook[];
  quiz: QuizResult[];
  prefs: { value: Partial<Prefs>; at: number } | null;
}
export const emptyOutbox = (): Outbox => ({ ticks: [], own: [], quiz: [], prefs: null });
/** What still waits to be sent. Whatever of it is damaged is left out, the rest must not get lost. */
export function soundOutbox(v: unknown): Outbox {
  if (!object(v)) return emptyOutbox();
  const p = v.prefs;
  return { ticks: all(v.ticks, isTick), own: all(v.own, isOwn), quiz: all(v.quiz, isQuiz), prefs: object(p) && object(p.value) && number(p.at) ? { value: p.value, at: p.at } : null };
}
