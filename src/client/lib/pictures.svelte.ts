import { SvelteMap } from 'svelte/reactivity';
import { toneStyle } from '../../shared/tones.ts';
import type { Layer, Paint, Scene } from '../scenes/kit.ts';

// The drawn pictures of the 24 months (src/client/scenes). They are drawing instructions, not images. Six
// months lie in one file, which is loaded when one of them is needed.
const FILES = [() => import('../scenes/jan-jun-1.ts'), () => import('../scenes/jul-dec-1.ts'), () => import('../scenes/jan-jun-2.ts'), () => import('../scenes/jul-dec-2.ts')];

export interface Picture {
  scene: Scene;
  /** The gradients its layers refer to. */
  defs: string;
  layers: Layer[];
  /** The tone at its upper edge. */
  top: number | 'g';
}

type Kit = { Paint: new (name: string) => Paint };
const scenes = new Map<number, { kit: Kit; scene: Scene }>();
const waiting = new Map<number, Promise<void>>();
let names = 0;

function draw(month: number): Picture | null {
  const s = scenes.get(month);
  if (!s) return null;
  const k = new s.kit.Paint(`p${names++}`);
  const layers = s.scene.draw(k);
  return { scene: s.scene, defs: k.defs, layers, top: k.top };
}
async function load(month: number) {
  const part = Math.floor(month / 6);
  let job = waiting.get(part);
  if (!job) {
    job = Promise.all([import('../scenes/kit.ts'), FILES[part]()]).then(([kit, file]) => file.default.forEach((scene, i) => scenes.set(part * 6 + i, { kit, scene })));
    waiting.set(part, job);
    // Without a connection there is none. The next one who asks tries again.
    job.catch(() => waiting.delete(part));
  }
  await job;
}

/** The picture of a month (0–23) at once, if its file is there already. */
export const drawn = draw;
/** The picture of a month, or null without a connection. */
export const picture = (month: number): Promise<Picture | null> =>
  load(month).then(
    () => draw(month),
    () => null,
  );

/** What the classes in the drawings stand for: areas f0–fg, lines l0–lg. */
export const INKS = [0, 1, 2, 3, 4, 5, 6, 'g'].map((t) => `.f${t}{fill:var(--t${t})}.l${t}{stroke:var(--t${t});fill:none}`).join('');

/* ---- Small still pictures, for the fields of the plan ---- */

const tiles = new SvelteMap<string, string>();
const asked = new Set<string>();
let queue = Promise.resolve();
const pause = () => new Promise<void>((done) => ('requestIdleCallback' in window ? requestIdleCallback(() => done(), { timeout: 400 }) : setTimeout(done, 16)));

/** Address of the small picture of a month in someone's colour. Undefined until it is drawn. */
export function tile(month: number, color: string, dark: boolean): string | undefined {
  const key = `${month} ${color} ${dark}`;
  if (!asked.has(key)) {
    asked.add(key);
    // One after the other, whenever the browser has a moment.
    queue = queue.then(async () => {
      await pause();
      const p = await picture(month);
      if (!p) return void asked.delete(key);
      const [x, y, side] = p.scene.tile;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${side} ${side}" width="240" height="240" style="${toneStyle(color, dark)}"><style>${INKS}</style><defs>${p.defs}</defs>${p.layers.map((l) => l.s).join('')}</svg>`;
      tiles.set(key, URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })));
    });
  }
  return tiles.get(key);
}
