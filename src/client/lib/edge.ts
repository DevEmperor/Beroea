import { BOOKS, CHAPTERS } from '../../shared/plan.ts';
import { motion } from './device.svelte.ts';

/**
 * The edge of a closed Bible: all 1189 chapters side by side, each as wide as it is long. What has been read
 * is coloured, like the dyed page edges of old Bibles. Under the pointer the pages spread apart.
 */
export class Edge {
  private x: CanvasRenderingContext2D;
  private observer: ResizeObserver;
  private frame = 0;
  /** Where it is spread (0–1), how far, and how far it should be. */
  private p = 0.5;
  private k = 0;
  private wanted = 0;
  private bloom: { chapters: Set<number>; since: number; p: number } | null = null;
  private intro: number | null = null;
  private cover = 5;
  chapters = new Set<number>();
  color = 'var(--accent)';

  constructor(
    private canvas: HTMLCanvasElement,
    private flat = false,
  ) {
    this.x = canvas.getContext('2d')!;
    this.observer = new ResizeObserver(() => this.paint());
    this.observer.observe(canvas);
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
  }

  private warp(t: number): number {
    if (this.k < 0.01) return t;
    const d = t - this.p;
    const m = d < 0 ? this.p : 1 - this.p;
    if (m <= 0) return t;
    const u = Math.abs(d) / m;
    return this.p + Math.sign(d) * m * (((this.k + 1) * u) / (this.k * u + 1));
  }
  private unwarp(s: number): number {
    if (this.k < 0.01) return s;
    const d = s - this.p;
    const m = d < 0 ? this.p : 1 - this.p;
    if (m <= 0) return s;
    const u = Math.abs(d) / m;
    return this.p + Math.sign(d) * m * (u / (this.k + 1 - this.k * u));
  }
  private share = (px: number) => Math.min(1, Math.max(0, (px - this.cover) / (this.canvas.clientWidth - 2 * this.cover)));

  /** The chapter under a point. */
  at(px: number): number {
    const t = this.unwarp(this.share(px));
    let a = 0;
    let z = CHAPTERS.length - 1;
    while (a < z) {
      const m = (a + z) >> 1;
      if (CHAPTERS[m].to < t) a = m + 1;
      else z = m;
    }
    return a;
  }
  /** Where a chapter is drawn, in px from the left. */
  position(chapter: number): number {
    const c = CHAPTERS[chapter];
    return this.cover + (this.canvas.clientWidth - 2 * this.cover) * this.warp((c.from + c.to) / 2);
  }

  spread(px: number) {
    if (this.bloom || this.intro !== null) return;
    const s = this.share(px);
    this.wanted = 7;
    if (!motion()) {
      this.k = this.wanted;
      this.p = s;
      return this.paint();
    }
    this.p = this.k < 0.3 ? s : this.p + (s - this.p) * 0.35;
    this.run();
  }
  close() {
    this.wanted = 0;
    if (!motion()) {
      this.k = 0;
      return this.paint();
    }
    this.run();
  }

  /** Opens the edge where a reading lies and lets its pages take on the colour. */
  add(chapters: number[]) {
    if (!motion()) return this.paint();
    this.bloom = { chapters: new Set(chapters), since: performance.now(), p: (CHAPTERS[chapters[0]].from + CHAPTERS[chapters.at(-1)!].to) / 2 };
    this.run();
  }
  /** The first look: the colour runs through the pages once from the left. */
  enter() {
    if (!motion()) return this.paint();
    this.intro = performance.now();
    this.run();
  }

  private run() {
    if (this.frame) return;
    const step = () => {
      this.frame = 0;
      const now = performance.now();
      if (this.bloom) {
        const q = (now - this.bloom.since) / 1150;
        if (q >= 1) {
          this.bloom = null;
          this.wanted = 0;
        } else {
          this.p = this.bloom.p;
          this.k = 6 * Math.sin(Math.PI * q);
        }
      }
      if (this.intro !== null && now - this.intro > 900) this.intro = null;
      if (!this.bloom) {
        this.k += (this.wanted - this.k) * 0.2;
        if (Math.abs(this.wanted - this.k) < 0.02) this.k = this.wanted;
      }
      this.paint();
      if (this.bloom || this.intro !== null || this.k !== this.wanted) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  private css(color: string): string {
    // Canvas does not know CSS variables.
    this.canvas.style.color = color;
    return getComputedStyle(this.canvas).color;
  }

  paint() {
    const { canvas: cv, x } = this;
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (!w || !h) return;
    const r = Math.min(3, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) {
      cv.width = Math.round(w * r);
      cv.height = Math.round(h * r);
    }
    x.setTransform(r, 0, 0, r, 0, 0);
    x.clearRect(0, 0, w, h);
    const big = !this.flat;
    const c = (this.cover = big ? 5 : 3);
    const top = big ? 3 : 1.5;
    const ih = h - 2 * top;
    const iw = w - 2 * c;
    const now = performance.now();

    // The two covers, slightly higher than the pages.
    x.fillStyle = this.css('var(--cover)');
    for (const left of [0, w - c]) {
      x.beginPath();
      x.roundRect(left, 0, c, h, c / 2);
      x.fill();
    }
    x.fillStyle = this.css('var(--page)');
    x.fillRect(c, top, iw, ih);

    x.fillStyle = this.css(this.color);
    const until = this.intro === null ? 2 : (1 - (1 - (now - this.intro) / 900) ** 3) * 1.02;
    for (let i = 0; i < CHAPTERS.length; i++) {
      if (!this.chapters.has(i)) continue;
      if (CHAPTERS[i].from > until) break;
      const blooming = this.bloom?.chapters.has(i);
      let height = ih;
      let j = i;
      if (blooming) height = ih * (1 - (1 - Math.min(1, (now - this.bloom!.since) / 420)) ** 3);
      else while (j + 1 < CHAPTERS.length && this.chapters.has(j + 1) && !this.bloom?.chapters.has(j + 1) && CHAPTERS[j + 1].from <= until) j++;
      const a = c + iw * this.warp(CHAPTERS[i].from);
      const z = c + iw * this.warp(CHAPTERS[j].to);
      x.fillRect(a, top + (ih - height) / 2, Math.max(0.8, z - a), height);
      i = j;
    }

    // Single leaves.
    const dark = document.documentElement.dataset.theme === 'dark';
    for (let px = c + 1.5, s = 7; px < w - c; px += 1.7) {
      s = (s * 73 + 41) % 101;
      x.fillStyle = dark ? `rgb(0 0 0/${0.05 + s / 650})` : `rgb(20 24 32/${0.02 + s / 1150})`;
      x.fillRect(px, top, 0.75, ih);
    }
    // Where one book ends and the next begins, once the pages are spread.
    if (this.k > 0.2) {
      x.fillStyle = this.css('var(--ink)');
      x.globalAlpha = Math.min(0.45, this.k / 9);
      let last = -9;
      BOOKS.forEach((b, i) => {
        const px = c + iw * this.warp(CHAPTERS[b.start].from);
        if (i && px - last > 7 && px < w - c - 4) {
          x.fillRect(px - 0.5, top, 1, ih);
          last = px;
        }
      });
      x.globalAlpha = 1;
    }
    // The block is slightly rounded.
    const g = x.createLinearGradient(0, top, 0, top + ih);
    g.addColorStop(0, 'rgb(0 0 0/.13)');
    g.addColorStop(0.18, 'rgb(0 0 0/0)');
    g.addColorStop(0.82, 'rgb(0 0 0/0)');
    g.addColorStop(1, 'rgb(0 0 0/.13)');
    x.fillStyle = g;
    x.fillRect(c, top, iw, ih);
  }
}

export const chaptersOf = (days: Iterable<number>, plan: { chapters: number[] }[]): Set<number> => {
  const out = new Set<number>();
  for (const d of days) for (const c of plan[d].chapters) out.add(c);
  return out;
};
