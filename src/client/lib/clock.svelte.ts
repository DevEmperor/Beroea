import { dateKey, MONTH_NAMES, planAt, WEEKDAYS, type DayInfo } from '../../shared/plan.ts';
import { planStart } from './schedule.svelte.ts';
import { stamp, wall } from './time.ts';

export { setServerTime, stamp, wall } from './time.ts';

export interface Today extends DayInfo {
  year: number;
  /** 1–12 */
  m: number;
  /** "2027-02-09" */
  key: string;
  /** "Dienstag, 9. Februar" */
  label: string;
  weekday: number;
}

/**
 * The time, kept current while the page is open: the day changes at midnight without a reload.
 * `now` as on the wall, `real` as on the server (they differ only with a pretended date).
 */
export const clock = $state({ now: wall(), real: stamp() });
const advance = () => {
  clock.now = wall();
  clock.real = stamp();
};
setInterval(advance, 15_000);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && advance());

const key = $derived(dateKey(new Date(clock.now)));
const current = $derived.by((): Today => {
  const [year, m, d] = key.split('-').map(Number);
  const weekday = new Date(year, m - 1, d).getDay();
  return { ...planAt(planStart(), year, m, d), year, m, key, weekday, label: `${WEEKDAYS[weekday]}, ${d}. ${MONTH_NAMES[m - 1]}` };
});
export const today = () => current;
