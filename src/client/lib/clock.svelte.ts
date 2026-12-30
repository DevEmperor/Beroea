import { dateKey, MONTH_NAMES, planAt, WEEKDAYS, type DayInfo } from '../../shared/plan.ts';

/**
 * The time, kept current while the page is open: the day changes at midnight without a reload. On the
 * local server a pretended date can be set (localStorage "beroea.now" = "2027-02-09T06:40"), for tests.
 */
let shift = 0;
if (globalThis.location?.hostname === 'localhost') {
  const pretended = localStorage.getItem('beroea.now');
  if (pretended) shift = new Date(pretended).getTime() - Date.now();
}
/** Difference to the server's clock, so a device with a wrong clock does not outvote the others. */
let offset = 0;
export const setServerTime = (now: number) => (offset = shift ? 0 : now - Date.now());

/** Time for everything that is sent to the server. */
export const stamp = () => Math.round(Date.now() + offset);
/** Time as the calendar on the wall says. */
export const wall = () => Date.now() + shift;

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


/** `now` as on the wall, `real` as on the server (they differ only with a pretended date). */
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
  return { ...planAt(year, m, d), year, m, key, weekday, label: `${WEEKDAYS[weekday]}, ${d}. ${MONTH_NAMES[m - 1]}` };
});
export const today = () => current;
