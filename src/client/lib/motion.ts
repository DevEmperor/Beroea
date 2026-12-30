import { tick } from 'svelte';
import { motion } from './device.svelte.ts';
import { onNavigate } from './router.svelte.ts';

const ORDER = ['/', '/plan', '/group', '/review', '/library', '/settings', '/admin'];

type ViewTransition = { finished: Promise<void>; ready: Promise<void>; skipTransition(): void };
const start = (change: () => void | Promise<void>): ViewTransition | null => {
  const d = document as Document & { startViewTransition?: (f: () => void | Promise<void>) => ViewTransition };
  if (!motion() || !d.startViewTransition || document.visibilityState !== 'visible') return null;
  const vt = d.startViewTransition(change);
  // A second change while one is still running skips the first. That is no error.
  vt.ready.catch(() => {});
  vt.finished.catch(() => {});
  return vt;
};

// Pages slide in from the side their tab lies on. Not as a view transition: that would swallow taps until
// it is over, and changing pages is what people do most, often quickly one after the other.
onNavigate((from, to, change) => {
  change();
  if (!motion()) return;
  const [a, b] = [ORDER.indexOf(from), ORDER.indexOf(to)];
  const x = a < 0 || b < 0 ? 0 : b > a ? 18 : -18;
  void tick().then(() =>
    document.querySelector('main')?.animate([{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }),
  );
});

/**
 * Lets one element grow into another: the reference in a list becomes the title of the sheet that opens.
 * `find` looks up the element in the new picture.
 */
export async function morph(from: Element | null | undefined, find: () => Element | null, change: () => void) {
  const el = from as HTMLElement | null;
  if (!el) return change();
  el.style.setProperty('view-transition-name', 'title');
  document.documentElement.dataset.change = 'sheet';
  let target: HTMLElement | null = null;
  const vt = start(async () => {
    el.style.removeProperty('view-transition-name');
    change();
    await tick();
    target = find() as HTMLElement | null;
    target?.style.setProperty('view-transition-name', 'title');
  });
  if (!vt) {
    el.style.removeProperty('view-transition-name');
    delete document.documentElement.dataset.change;
    return change();
  }
  await vt.finished.catch(() => {});
  (target as HTMLElement | null)?.style.removeProperty('view-transition-name');
  delete document.documentElement.dataset.change;
}
