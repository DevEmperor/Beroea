/**
 * Whether someone is looking at the page and doing something. After a while without a touch the pictures
 * stand still, so a phone lying open on the table does not use its battery for them.
 */
const REST = 75_000;
let awake = $state(true);
let timer = 0;

function stir() {
  awake = true;
  clearTimeout(timer);
  timer = window.setTimeout(() => (awake = false), REST);
}
for (const e of ['pointerdown', 'pointermove', 'scroll', 'keydown', 'focus']) addEventListener(e, stir, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && stir());
stir();

export const isAwake = () => awake;
