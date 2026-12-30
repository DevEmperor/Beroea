import { local } from './keep.ts';

/**
 * What time it is. On the local server a pretended date can be set (localStorage "beroea.now" =
 * "2027-02-09T06:40"), for tests.
 */
let shift = 0;
if (globalThis.location?.hostname === 'localhost') {
  const pretended = local.get('beroea.now');
  if (pretended) shift = new Date(pretended).getTime() - Date.now();
}
/** Difference to the server's clock, so a device with a wrong clock does not outvote the others. */
let offset = 0;
export const setServerTime = (now: number) => (offset = shift ? 0 : now - Date.now());

/** Time for everything that is sent to the server. */
export const stamp = () => Math.round(Date.now() + offset);
/** Time as the calendar on the wall says. */
export const wall = () => Date.now() + shift;
