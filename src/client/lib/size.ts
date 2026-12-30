// How large everything is. The pages are drawn a little smaller than they are designed, that is "100 %".
//
// On phones and tablets the page is laid out for a wider or narrower screen and then drawn smaller or larger
// (the scale in the viewport meta tag). So whatever depends on the width of the screen is right by itself.
// Browsers on computers do not follow that tag. There the body is zoomed (CSS), the window stays as it is:
//   - getBoundingClientRect, clientX and innerWidth count pixels of the window,
//   - offsetWidth, clientWidth, scrollTop and everything in CSS count pixels of the page. zoom() is between them.
//   - vw and vh are pixels of the window, too. Where they matter on a computer they are divided by --zoom.

const BASE = 0.9;
const SIZES = [80, 90, 100, 110, 120, 130, 140, 150];
/** No page gets narrower than this, everything is still in its place there. */
const NARROWEST = 288;

const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]');
const built = meta?.content ?? '';
/** Whether the browser follows the viewport tag. Guessed first, checked as soon as something is drawn. */
let follows = matchMedia('(pointer: coarse)').matches;
let size = 100;
let drawn = 1;

/** Pixels of the window for one pixel of the page. */
export const zoom = () => drawn;
export const isSize = (v: unknown): v is number => SIZES.includes(v as number);

/** The sizes that fit on this screen, held upright, or in this window. */
export function sizesHere(): number[] {
  const width = follows ? Math.min(screen.width, screen.height) : innerWidth;
  // The zoom does not change which layout a window gets, so each of them needs the room it is made for.
  const least = follows ? NARROWEST : innerWidth >= 900 ? 800 : 360;
  return SIZES.filter((s) => s <= 100 || (width * 100) / (s * BASE) >= least);
}

export function setSize(chosen = size) {
  size = chosen;
  const scale = Math.round(Math.min(size, sizesHere().at(-1)!) * BASE) / 100;
  drawn = follows ? 1 : scale;
  const content = follows ? built.replace(/initial-scale=[\d.]+/, `initial-scale=${scale}`) : built;
  if (meta && meta.content !== content) meta.content = content;
  const { style } = document.documentElement;
  style.setProperty('--zoom', String(drawn));
  style.setProperty('--scale', String(follows ? scale : 1));
}

addEventListener('resize', () => follows || setSize());
// A tablet with a mouse, or a computer with a touchscreen: what was drawn shows which way it goes.
addEventListener('load', () =>
  requestAnimationFrame(() => {
    const asked = Number(/initial-scale=([\d.]+)/.exec(meta?.content ?? '')?.[1]);
    const seen = window.visualViewport?.scale ?? 1;
    if (!(Math.abs(asked - 1) > 0.04)) return;
    // Either the browser says so, or the page is as wide as the screen would be at that scale.
    const width = document.documentElement.clientWidth * asked;
    const right = Math.abs(seen - asked) < 0.03 || [screen.width, screen.height].some((w) => Math.abs(w - width) < 2);
    if (right === follows || (!right && Math.abs(seen - 1) > 0.01)) return;
    follows = right;
    setSize();
  }),
);
