// What people type and what devices send is taken as it comes, so both sides clean it the same way.
import { FIRST_START, LAST_START, MONTHS } from './plan.ts';
import { DEFAULT_PREFS, type Prefs } from './types.ts';

/** A whole number within limits. */
export const int = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

// Control characters, halves of characters, everything invisible and marks that turn the direction of the text.
// The joiner U+200D has a rule of its own.
const HIDDEN = /[\p{Cc}\p{Cs}\u115f\u1160\u2800\u3164\uffa0]|(?!\u200d)\p{Cf}/gu;
/** The joiner holds emoji such as a family together. Anywhere else it is only one more invisible character. */
const JOINER = /(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}\ufe0f])\u200d|\u200d(?!\p{Extended_Pictographic})/gu;
/** Letters with more marks than any language needs run into the lines above and below. */
const MARKS = /(\p{M}{4})\p{M}+/gu;

/** A name or a title: one line, trimmed, and nothing in it that cannot be seen. */
export const tidy = (s: string): string => s.replace(/\s+/g, ' ').replace(HIDDEN, '').replace(JOINER, '').replace(MARKS, '$1').trim();

/** Not longer than `max`, without cutting a character in two. */
export const cut = (s: string, max: number): string => s.slice(0, max).replace(/[\ud800-\udbff]$/, '').trim();

/** Only known settings with sensible values, whatever was sent. */
export function cleanPrefs(v: Partial<Prefs> | null | undefined): Prefs {
  const p = { ...DEFAULT_PREFS };
  if (!v || typeof v !== 'object') return p;
  if (v.tool === 'bibleserver' || v.tool === 'youversion' || v.tool === 'own') p.tool = v.tool;
  if (typeof v.bibleserver === 'string' && /^[\p{L}0-9]{2,8}$/u.test(v.bibleserver)) p.bibleserver = v.bibleserver;
  if (typeof v.youversion === 'string' && /^\d{1,6}$/.test(v.youversion)) p.youversion = v.youversion;
  for (const k of ['watchword', 'videos', 'quiz'] as const) if (typeof v[k] === 'boolean') p[k] = v[k];
  if (int(v.start, FIRST_START, LAST_START)) p.start = v.start;
  if (int(v.startMonth, 0, MONTHS.length - 1)) p.startMonth = v.startMonth;
  if (int(v.seenMonth, -1, MONTHS.length)) p.seenMonth = v.seenMonth;
  if (Array.isArray(v.hints)) p.hints = [...new Set(v.hints.filter((h) => typeof h === 'string' && /^[a-z-]{1,30}$/.test(h)))].slice(0, 30);
  return p;
}
