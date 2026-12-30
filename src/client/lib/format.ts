import { dateKey, WEEKDAYS } from '../../shared/plan.ts';

/** "Miriam, Tobias und Hanna" */
export const list = (items: string[]): string => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} und ${items.at(-1)}`);

const WORDS = ['keine', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
export const word = (n: number): string => WORDS[n] ?? String(n);
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** What stands for a person without a picture. An emoji of several parts, such as a family, stays whole. */
export function firstLetter(name: string): string {
  const s = name.trim();
  const whole = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('de').segment(s).containing(0)?.segment : [...s][0];
  return whole?.toUpperCase() ?? '?';
}

export const minutes = (n: number): string => (n === 1 ? 'eine Minute' : `${n} Minuten`);

/** "gerade eben", "heute um 06:40", "gestern", "am Dienstag", "am 3. Februar" */
export function when(at: number, now: number): string {
  const d = new Date(at);
  if (now - at < 120_000) return 'gerade eben';
  const day = 86_400_000;
  const days = Math.round((startOfDay(now) - startOfDay(at)) / day);
  if (days <= 0) return `heute um ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
  if (days === 1) return 'gestern';
  if (days < 7) return `am ${WEEKDAYS[d.getDay()]}`;
  return `am ${d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`;
}
function startOfDay(at: number): number {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
export const isToday = (at: number, now: number): boolean => dateKey(new Date(at)) === dateKey(new Date(now));

/** "40 Minuten", "3 Stunden und 20 Minuten", "42 Stunden" */
export function duration(min: number): string {
  if (min < 55) return minutes(Math.round(min));
  const rounded = min < 600 ? Math.round(min / 10) * 10 : Math.round(min / 60) * 60;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return `${h === 1 ? 'eine Stunde' : `${h}\u00a0Stunden`}${m ? ` und ${m}\u00a0Minuten` : ''}`;
}
