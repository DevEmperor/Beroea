// The drawing tools for the monthly pictures. A picture is 900 wide and 300 high, and what it is about
// stands around x = 600: phones show the part around it, large screens also the land to the left.
//
// Everything is worked out on the device from a few numbers. That gives fine detail (every blade of grass,
// every star) without sending it over the network. Fills are classes: f0 (darkest) to f6 (lightest) and fg
// (light of sun and fire), lines l0 to l6 and lg. The colours behind them come from tones.ts.

export const W = 900;
export const H = 300;
export type P = [x: number, y: number];

/** What moves lies in a layer of its own, so the browser only shifts it and never has to paint it again. */
export interface Layer {
  s: string;
  /** Name of the movement, see Scene.svelte. */
  move?: string;
  /** The point it turns around. */
  at?: P;
  /** Seconds one round takes, and how far into it the layer begins. */
  time?: number;
  wait?: number;
}

export interface Scene {
  /** What it shows, in a few words, and where it is told. */
  text: string;
  ref: string;
  /** Where the middle of a narrow picture lies. */
  focus?: number;
  /** The square for small tiles: left, top, side. */
  tile: [x: number, y: number, side: number];
  draw(k: Paint): Layer[];
}

const r1 = (v: number) => String(Math.round(v * 10) / 10);

/** Random numbers that are the same every time. */
export function dice(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, in: (min: number, max: number) => min + next() * (max - min), pick: <T>(list: T[]) => list[Math.floor(next() * list.length)] };
}
export type Dice = ReturnType<typeof dice>;

/** A wavy line between -1 and 1. Each octave adds bends half as long and half as high. */
function noise(seed: number, octaves: number, length: number) {
  const d = dice(seed);
  const table = Array.from({ length: 512 }, () => d.next() * 2 - 1);
  return (x: number) => {
    let sum = 0;
    let part = 1;
    let all = 0;
    for (let o = 0, l = length; o < octaves; o++, l /= 2.1, part *= 0.5) {
      const p = x / l + o * 37;
      const i = Math.floor(p);
      const f = p - i;
      const s = f * f * (3 - 2 * f);
      const a = table[((i % 512) + 512) % 512];
      sum += part * (a + (table[(((i + 1) % 512) + 512) % 512] - a) * s);
      all += part;
    }
    return sum / all;
  };
}

/* ---- Lines and areas ---- */

export const line = (pts: P[]) => 'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L');
/** The same points with round corners. */
export function soft(pts: P[]): string {
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    d += `Q${r1(x)} ${r1(y)} ${r1((x + pts[i + 1][0]) / 2)} ${r1((y + pts[i + 1][1]) / 2)}`;
  }
  const [x, y] = pts[pts.length - 1];
  return d + `L${r1(x)} ${r1(y)}`;
}
/** A full circle as part of a path. */
export const dot = (x: number, y: number, r: number) => `M${r1(x - r)} ${r1(y)}a${+r.toFixed(2)} ${+r.toFixed(2)} 0 1 0 ${+(r * 2).toFixed(2)} 0a${+r.toFixed(2)} ${+r.toFixed(2)} 0 1 0 ${-(r * 2).toFixed(2)} 0z`;
export const path = (d: string, cls: string, more = '') => `<path class="${cls}" d="${d}"${more && ' ' + more}/>`;
export const circle = (x: number, y: number, r: number, cls: string, more = '') => `<circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"${more && ' ' + more}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, cls: string, more = '') => `<ellipse class="${cls}" cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}"${more && ' ' + more}/>`;
export const box = (x: number, y: number, w: number, h: number, cls: string, more = '') => `<rect class="${cls}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${more && ' ' + more}/>`;
export const group = (s: string, more: string) => `<g ${more}>${s}</g>`;
/** Moves, scales and turns a drawing that was made around 0, 0. */
export const put = (s: string, x: number, y: number, scale = 1, more: { flip?: boolean; turn?: number } = {}) =>
  `<g transform="translate(${r1(x)} ${r1(y)})${more.turn ? ` rotate(${r1(more.turn)})` : ''} scale(${(more.flip ? -scale : scale).toFixed(3)} ${scale.toFixed(3)})">${s}</g>`;
const alpha = (o: number) => `opacity="${o}"`;

/** The upper edge of a stretch of land. `rough` many small jags, otherwise gentle hills. */
export function ridge(seed: number, y: number | ((x: number) => number), amp: number, { length = 160, octaves = 4, step = 7, from = 0, to = W } = {}): P[] {
  const n = noise(seed, octaves, length);
  const out: P[] = [];
  for (let x = from; x <= to + step; x += step) out.push([Math.min(x, to), (typeof y === 'number' ? y : y(x)) + n(x) * amp]);
  return out;
}
/** Everything below an edge. */
export const land = (pts: P[], cls: string, more = '', round = true) => path(`${(round ? soft : line)(pts)}V${H + 2}H${r1(pts[0][0])}z`, cls, more);
/** The height of an edge at some x, to put things on it. */
export function on(pts: P[], x: number): number {
  const i = pts.findIndex((p) => p[0] >= x);
  if (i <= 0) return pts[Math.max(0, i)][1];
  const [a, b] = [pts[i - 1], pts[i]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
}

/** Colours that change over a distance. Every picture on the page needs names of its own for them. */
export class Paint {
  defs = '';
  private n = 0;
  private name: string;
  constructor(name: string) {
    this.name = name;
  }
  /** From `y1` to `y2`, stops as [tone, opacity, place]. Returns the attribute to add. */
  down(y1: number, y2: number, stops: [tone: number | 'g', opacity?: number, at?: number][], across = false): string {
    const id = `${this.name}-${this.n++}`;
    const way = across ? `x1="${y1}" x2="${y2}" y1="0" y2="0"` : `x1="0" x2="0" y1="${y1}" y2="${y2}"`;
    this.defs += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${way}>${this.stops(stops)}</linearGradient>`;
    return `style="fill:url(#${id})"`;
  }
  round(x: number, y: number, r: number, stops: [tone: number | 'g', opacity?: number, at?: number][]): string {
    const id = `${this.name}-${this.n++}`;
    this.defs += `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}">${this.stops(stops)}</radialGradient>`;
    return `style="fill:url(#${id})"`;
  }
  /** Only what lies inside this shape is drawn. */
  clip(shape: string): string {
    const id = `${this.name}-${this.n++}`;
    this.defs += `<clipPath id="${id}">${shape}</clipPath>`;
    return `clip-path="url(#${id})"`;
  }
  private stops(list: [tone: number | 'g', opacity?: number, at?: number][]) {
    return list.map(([t, o = 1, at], i) => `<stop offset="${at ?? i / (list.length - 1)}" style="stop-color:var(--t${t})${o < 1 ? `;stop-opacity:${o}` : ''}"/>`).join('');
  }

  /** The tone at the very top. What lies above the picture takes it on. */
  top: number | 'g' = 1;
  sky(...tones: (number | 'g')[]): string {
    this.top = tones[0];
    return box(0, 0, W, H, '', this.down(0, 250, tones.map((t) => [t])));
  }
  /** Light around something. */
  glow(x: number, y: number, r: number, strength = 0.6, tone: number | 'g' = 'g'): string {
    return circle(x, y, r, '', this.round(x, y, r, [[tone, strength], [tone, strength * 0.42, 0.35], [tone, strength * 0.12, 0.7], [tone, 0]]));
  }
  /** Haze that lies in the valleys. */
  mist(y1: number, y2: number, tone: number | 'g', strength: number): string {
    return box(0, y1, W, y2 - y1, '', this.down(y1, y2, [[tone, 0], [tone, strength, 0.7], [tone, 0]]));
  }
  /** A hill that gets lighter towards its foot, because the air in between does that. */
  far(pts: P[], tone: number, foot: number, top: number, bottom: number, round = true): string {
    return land(pts, '', this.down(top, bottom, [[tone], [foot]]), round);
  }

  /** A mountain: its outline, the side in the shade and the spurs that run down from the ridge. */
  peak(seed: number, x: number, y: number, left: number, right: number, base: number, tones: [light: number, shade: number, spur: number], bend = 0.12): string {
    const d = dice(seed);
    const slope = (dir: number, w: number) => {
      const pts: P[] = [];
      const n = Math.max(6, Math.round(w / 11));
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        // Steep at the top, flatter at the foot.
        pts.push([x + dir * w * (t ** 1.12) + d.in(-1, 1) * w * 0.018, y + (base - y) * (t ** 0.86) + d.in(-1, 1) * (base - y) * 0.022]);
      }
      return pts;
    };
    const l = slope(-1, left);
    const r = slope(1, right);
    const high = base - y;
    // The ridge that comes towards us, and where a point `q` of the way between it and the outline lies.
    const way = [0, d.in(-0.04, 0.02), d.in(0.02, 0.09), d.in(-0.06, 0.02), d.in(0.03, 0.1), d.in(-0.03, 0.04), 0.02];
    const ridgeAt = (t: number) => {
      const i = Math.min(5, Math.floor(t * 6));
      return x + right * bend * t + right * (way[i] + (way[i + 1] - way[i]) * (t * 6 - i));
    };
    const at = (t: number, q: number): P => {
      const m = ridgeAt(t);
      return [m + ((q < 0 ? x - left * t ** 1.3 : x + right * t ** 1.3) - m) * Math.abs(q), y + high * t];
    };
    const mid: P[] = [];
    for (let i = 1; i <= 26; i++) mid.push([ridgeAt(i / 26) + d.in(-1, 1) * right * 0.012, y + (high * i) / 26]);
    const whole = line([...l.slice().reverse(), [x, y], ...r]) + 'z';
    // Spurs: they run down with the slope, sharp on one side and worn away on the other.
    const spur = (q: number, from: number, to: number, w: number) => {
      const a: P[] = [];
      const b: P[] = [];
      const wide = q < 0 ? left : right;
      for (let i = 0; i <= 9; i++) {
        const t = from + ((to - from) * i) / 9;
        const [px, py] = at(t, q + Math.sin(i * 1.3 + q * 9) * 0.022);
        a.push([px, py]);
        b.push([px + wide * w * Math.sin((Math.PI * (i + 0.2)) / 9.6) * (i % 2 ? 1.18 : 0.72) * (0.5 + t), py + 2]);
      }
      return line([...a, ...b.reverse()]) + 'z';
    };
    let shade = '';
    let lit = '';
    let deep = '';
    const n = Math.max(4, Math.round((left + right) / 60));
    for (let i = 0; i < n; i++) {
      const q = (i + d.in(0.25, 0.75)) / n;
      const from = 0.1 + q * 0.3 + d.in(0, 0.14);
      shade += spur(-q, from, Math.min(1, from + d.in(0.4, 0.75)), d.in(0.05, 0.1));
      deep += spur(-q * 0.96 - 0.02, from + 0.16, Math.min(1, from + d.in(0.45, 0.7)), d.in(0.02, 0.045));
      lit += spur(q, from + 0.05, Math.min(1, from + d.in(0.35, 0.7)), d.in(0.035, 0.075));
    }
    const id = this.clip(`<path d="${whole}"/>`);
    const s = path(whole, `f${tones[0]}`) + path(line([[x, y], ...r, ...mid.slice().reverse()]) + 'z', `f${tones[1]}`);
    return s + group(path(shade, `f${tones[1]}`, alpha(0.42)) + path(deep, `f${tones[1]}`, alpha(0.6)) + path(lit, `f${tones[2]}`, alpha(0.34)), id);
  }
  /** Light that comes from a point in single rays and fades on the way. */
  beams(x: number, y: number, r: number, n: number, from: number, to: number, strength: number, tone: number | 'g' = 'g'): string {
    return rays(x, y, r, n, from, to, '', this.round(x, y, r, [[tone, strength], [tone, strength * 0.7, 0.4], [tone, 0]]));
  }
  /** A cloud with body: dark below, lit from above. */
  puff(seed: number, x: number, y: number, w: number, tones: [low: number | 'g', high: number | 'g'], opacity = 1): string {
    return cloud(seed, x, y, w, '', this.down(y - w * 0.3, y, [[tones[1]], [tones[0]]]) + (opacity < 1 ? ` ${alpha(opacity)}` : ''));
  }
  /** Lets something fade out towards the bottom of a circle's upper half. */
  fade(x: number, y: number, r: number): string {
    const id = `${this.name}-${this.n++}`;
    const area = `x="${x - r}" y="${y - r}" width="${r * 2}" height="${r}"`;
    this.defs += `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y - r}" y2="${y}"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient><mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="url(#${id}g)"/></mask>`;
    return `mask="url(#${id})"`;
  }
}

/** Smoke or a heavy cloud: heaped balls in three tones, the light falls from the upper left. */
export function smoke(seed: number, x: number, y: number, w: number, h: number, n: number, tones: [dark: string, mid: string, light: string], from: P = [-0.16, -0.2]): string {
  const d = dice(seed);
  // Evenly along the longer side, so that nothing falls apart, thicker in the middle.
  const balls = Array.from({ length: n }, (_, i) => {
    const t = ((i + d.next()) / n) * 2 - 1;
    const thick = Math.sqrt(Math.max(0, 1 - t * t));
    const off = (d.next() + d.next() - 1) * thick;
    const [px, py] = w > h ? [t, off] : [off, t];
    return { x: x + (px * w) / 2, y: y + (py * h) / 2, r: Math.min(w, h) * d.in(0.24, 0.46) * (0.5 + thick * 0.62), o: d.next() };
  }).sort((a, b) => a.o - b.o);
  const all = (far: number, s: number) => balls.map((b) => dot(b.x + b.r * from[0] * far, b.y + b.r * from[1] * far, b.r * s)).join('');
  return path(all(0, 1), tones[0]) + path(all(1, 0.82), tones[1]) + path(all(1.75, 0.62), tones[2]);
}

/* ---- Sky ---- */

/** Stars in three groups, each to twinkle on its own. Only few are bright. */
export function stars(seed: number, n: number, bottom: number, from = 0, to = W): [string, string, string] {
  const d = dice(seed);
  const out = ['', '', ''].map(() => dots());
  for (let i = 0; i < n; i++) {
    const y = bottom * d.next() ** 1.25;
    const r = d.next() < 0.1 ? d.in(1.3, 1.8) : d.in(0.45, 1.05);
    out[i % 3].add(d.in(from, to), y, r, (r > 1.2 ? 0.95 : d.in(0.35, 0.85)) * (1 - (y / bottom) * 0.45));
  }
  return out.map((o) => o.done()) as [string, string, string];
}
/** Many dots in few paths, gathered by how clear they are. */
export function dots(cls = 'fg') {
  const by = ['', '', '', '', ''];
  return {
    add: (x: number, y: number, r: number, o = 1) => void (by[Math.max(0, Math.min(4, Math.ceil(o * 5) - 1))] += dot(x, y, r)),
    done: () => by.map((d, i) => d && path(d, cls, i < 4 ? alpha((i + 1) / 5) : '')).join(''),
  };
}
/** A band of countless stars from one point to another. */
export function milkyWay(k: Paint, seed: number, [x1, y1]: P, [x2, y2]: P, wide: number, n: number): string {
  const d = dice(seed);
  let s = '';
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    s += k.glow(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + d.in(-0.2, 0.2) * wide, wide * d.in(1.1, 1.7), d.in(0.1, 0.17), 5);
  }
  const all = dots();
  for (let i = 0; i < n; i++) {
    const t = d.next();
    all.add(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + (d.next() + d.next() + d.next() - 1.5) * wide, d.in(0.28, 0.8), d.in(0.25, 0.75));
  }
  return s + all.done();
}
/** A star with four long rays. */
export const bright = (x: number, y: number, r: number, cls = 'fg') => {
  const s = r * 0.16;
  return path(`M${r1(x)} ${r1(y - r)}Q${r1(x + s)} ${r1(y - s)} ${r1(x + r)} ${r1(y)}Q${r1(x + s)} ${r1(y + s)} ${r1(x)} ${r1(y + r)}Q${r1(x - s)} ${r1(y + s)} ${r1(x - r)} ${r1(y)}Q${r1(x - s)} ${r1(y - s)} ${r1(x)} ${r1(y - r)}z`, cls);
};
export const moon = (x: number, y: number, r: number, cls = 'fg') => {
  // The part in the light, open towards the upper left.
  return path(`M${r1(x + r * 0.42)} ${r1(y - r * 0.91)}A${r} ${r} 0 1 1 ${r1(x - r * 0.91)} ${r1(y + r * 0.42)}A${r} ${r} 0 0 0 ${r1(x + r * 0.42)} ${r1(y - r * 0.91)}z`, cls);
};
/** A cloud with a flat foot and a row of bumps, the light from above. */
export function cloud(seed: number, x: number, y: number, w: number, cls: string, more = ''): string {
  const d = dice(seed);
  const n = Math.max(4, Math.round(w / 17));
  let s = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const h = Math.sin(Math.PI * (0.08 + t * 0.84)) ** 0.8;
    const r = (w / n) * d.in(0.62, 0.98) * (0.45 + h * 0.75);
    const cx = x + (t - 0.5) * w * 0.92;
    s += `M${r1(cx - r)} ${r1(y - r * 0.55)}a${r1(r)} ${r1(r)} 0 1 1 ${r1(r * 2)} 0a${r1(r)} ${r1(r * 0.55)} 0 0 1 ${r1(-r * 2)} 0z`;
  }
  const foot = w * 0.034;
  s += `M${r1(x - w / 2)} ${r1(y - foot * 2)}h${r1(w)}a${r1(foot)} ${r1(foot)} 0 0 1 0 ${r1(foot * 2)}h${r1(-w)}a${r1(foot)} ${r1(foot)} 0 0 1 0 ${r1(-foot * 2)}z`;
  return path(s, cls, more);
}
/** Long thin veils, as they lie in front of a low sun. */
export const veil = (x: number, y: number, w: number, h: number, cls: string, more = '') =>
  path(`M${r1(x - w / 2)} ${r1(y)}Q${r1(x - w * 0.2)} ${r1(y - h)} ${r1(x + w * 0.05)} ${r1(y - h * 0.5)}T${r1(x + w / 2)} ${r1(y)}Q${r1(x + w * 0.2)} ${r1(y + h * 0.7)} ${r1(x - w * 0.08)} ${r1(y + h * 0.35)}T${r1(x - w / 2)} ${r1(y)}z`, cls, more);
/** Rays from a point, between two angles (0 is up). */
export function rays(x: number, y: number, r: number, n: number, from: number, to: number, cls: string, more = ''): string {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = ((from + ((to - from) * (i + 0.5)) / n) * Math.PI) / 180;
    const w = (((to - from) / n) * (i % 2 ? 0.2 : 0.3) * Math.PI) / 180;
    s += `M${r1(x)} ${r1(y)}L${r1(x + Math.sin(a - w) * r)} ${r1(y - Math.cos(a - w) * r)}L${r1(x + Math.sin(a + w) * r)} ${r1(y - Math.cos(a + w) * r)}z`;
  }
  return path(s, cls, more);
}

/* ---- Water ---- */

/** Light on water: short flat strokes, longer and further apart towards the front. `at` gathers them under a light. */
export function glitter(seed: number, y1: number, y2: number, n: number, at?: { x: number; spread: number }, from = 0, to = W): string {
  const d = dice(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const t = d.next();
    const y = y1 + (y2 - y1) * t;
    const w = (3 + t * 15) * d.in(0.5, 1.3);
    const x = at ? at.x + (d.next() + d.next() - 1) * at.spread * (0.4 + t * 0.9) : d.in(from, to);
    const h = 0.5 + t * 1;
    s += `M${r1(x - w)} ${r1(y)}q${r1(w)} ${r1(-h)} ${r1(w * 2)} 0q${r1(-w)} ${r1(h)} ${r1(-w * 2)} 0z`;
  }
  return s;
}

/* ---- What grows ---- */

/** Blades of grass along an edge. */
export function grass(seed: number, pts: P[], n: number, h: number, from = 0, to = W): string {
  const d = dice(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = d.in(from, to);
    const y = on(pts, x) + 2;
    const tall = h * d.in(0.45, 1.15);
    const bend = d.in(-0.55, 0.55) * tall;
    s += `M${r1(x - 1)} ${r1(y)}Q${r1(x + bend * 0.2)} ${r1(y - tall * 0.6)} ${r1(x + bend)} ${r1(y - tall)}Q${r1(x + bend * 0.35 + 1)} ${r1(y - tall * 0.5)} ${r1(x + 1.1)} ${r1(y)}z`;
  }
  return s;
}
/** Stones along an edge. */
export function stones(seed: number, pts: P[], n: number, size: number, from = 0, to = W): string {
  const d = dice(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = d.in(from, to);
    const w = size * d.in(0.4, 1.2);
    s += `M${r1(x - w)} ${r1(on(pts, x) + 2)}l${r1(w * 0.35)} ${r1(-w * d.in(0.5, 0.9))} ${r1(w * 0.75)} ${r1(-w * 0.12)} ${r1(w * 0.75)} ${r1(w * 0.6)} ${r1(w * 0.1)} ${r1(w * 0.45)}z`;
  }
  return s;
}
/** A date palm. Its leaves hang from the top, each with a feathered lower edge. */
export function palm(seed: number, x: number, y: number, h: number, cls: string, bend = 0.12): string {
  const d = dice(seed);
  const tx = x + h * bend;
  const ty = y - h;
  const w = h * 0.032;
  let s = `M${r1(x - w * 1.5)} ${r1(y)}Q${r1(x - w * 0.6 + h * bend * 0.1)} ${r1(y - h * 0.5)} ${r1(tx - w * 0.7)} ${r1(ty)}h${r1(w * 1.4)}Q${r1(x + w + h * bend * 0.2)} ${r1(y - h * 0.5)} ${r1(x + w * 1.5)} ${r1(y)}z`;
  for (const a of [-172, -146, -118, -92, -64, -36, -8, 20, -200]) {
    const l = h * d.in(0.36, 0.46);
    const t = ((a + d.in(-7, 7)) * Math.PI) / 180;
    // Out along the angle, then the tip gives in to its weight.
    const [ex, ey] = [tx + Math.cos(t) * l, ty + Math.sin(t) * l * 0.62 + l * 0.34];
    const [cx, cy] = [tx + Math.cos(t) * l * 0.62, ty + Math.sin(t) * l * 0.82 - l * 0.06];
    s += `M${r1(tx)} ${r1(ty)}Q${r1(cx)} ${r1(cy)} ${r1(ex)} ${r1(ey)}`;
    for (let i = 5; i > 0; i--) {
      const k = i / 6;
      const [px, py] = [(1 - k) ** 2 * tx + 2 * k * (1 - k) * cx + k * k * ex, (1 - k) ** 2 * ty + 2 * k * (1 - k) * cy + k * k * ey];
      const tooth = l * 0.17 * (1 - k * 0.45);
      s += `L${r1(px + Math.cos(t) * tooth * 0.5)} ${r1(py + tooth)}L${r1(px - Math.cos(t) * 1.2)} ${r1(py + tooth * 0.28)}`;
    }
    s += 'z';
  }
  return path(s, cls);
}
/** A slim cypress. */
export const cypress = (x: number, y: number, h: number, cls: string) =>
  path(`M${r1(x - h * 0.02)} ${r1(y)}v${r1(-h * 0.1)}C${r1(x - h * 0.17)} ${r1(y - h * 0.16)} ${r1(x - h * 0.12)} ${r1(y - h * 0.62)} ${r1(x)} ${r1(y - h)}C${r1(x + h * 0.12)} ${r1(y - h * 0.62)} ${r1(x + h * 0.17)} ${r1(y - h * 0.16)} ${r1(x + h * 0.02)} ${r1(y - h * 0.1)}v${r1(h * 0.1)}z`, cls);
/** A tree with a wide crown (olive, terebinth, acacia when `flat`). `lit` is the side towards the light. */
export function tree(seed: number, x: number, y: number, h: number, cls: string, { flat = false, lit = '', lean = 0 } = {}): string {
  const d = dice(seed);
  const cx = x + lean * h;
  const cy = y - h * (flat ? 0.78 : 0.66);
  const trunk = `M${r1(x - h * 0.055)} ${r1(y + 1)}Q${r1(x - h * 0.01)} ${r1(y - h * 0.22)} ${r1(cx - h * 0.2)} ${r1(cy)}L${r1(cx - h * 0.13)} ${r1(cy)}Q${r1(x + h * 0.015)} ${r1(y - h * 0.32)} ${r1(cx - h * 0.02)} ${r1(cy)}h${r1(h * 0.05)}Q${r1(x + h * 0.05)} ${r1(y - h * 0.32)} ${r1(cx + h * 0.17)} ${r1(cy)}l${r1(h * 0.06)} ${r1(h * 0.02)}Q${r1(x + h * 0.06)} ${r1(y - h * 0.2)} ${r1(x + h * 0.075)} ${r1(y + 1)}z`;
  const leaves = (n: number, w: number, up: number, size: number, cx: number) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = d.next() * Math.PI * 2;
      const k = Math.sqrt(d.next());
      const r = h * size * d.in(0.7, 1.25);
      const [px, py] = [cx + Math.cos(a) * k * h * w, cy - h * up + Math.sin(a) * k * h * (flat ? 0.07 : 0.2)];
      s += `M${r1(px - r)} ${r1(py)}a${r1(r)} ${r1(r * (flat ? 0.6 : 0.85))} 0 1 0 ${r1(r * 2)} 0a${r1(r)} ${r1(r * (flat ? 0.6 : 0.85))} 0 1 0 ${r1(-r * 2)} 0z`;
    }
    return s;
  };
  return path(trunk + leaves(flat ? 16 : 22, flat ? 0.5 : 0.34, flat ? 0.05 : 0.12, 0.12, cx), cls) + (lit && path(leaves(12, flat ? 0.34 : 0.15, flat ? 0.07 : 0.14, 0.08, cx - h * 0.08), lit, alpha(0.75)));
}
/** A low bush. */
export function bush(seed: number, x: number, y: number, w: number, cls: string): string {
  const d = dice(seed);
  let s = '';
  for (let i = 0; i < 7; i++) {
    const r = w * d.in(0.16, 0.3);
    s += `M${r1(x + (i / 6 - 0.5) * w - r)} ${r1(y)}a${r1(r)} ${r1(r * d.in(0.9, 1.3))} 0 0 1 ${r1(r * 2)} 0z`;
  }
  return path(s, cls);
}
/** A leaf from 0, 0 to the right, one long. */
export const leaf = (x: number, y: number, l: number, turn: number, w = 0.3) => {
  const t = (turn * Math.PI) / 180;
  const at = (a: number, b: number) => `${r1(x + Math.cos(t) * a * l - Math.sin(t) * b * l)} ${r1(y + Math.sin(t) * a * l + Math.cos(t) * b * l)}`;
  return `M${r1(x)} ${r1(y)}C${at(0.25, -w)} ${at(0.7, -w)} ${at(1, 0)}C${at(0.7, w)} ${at(0.25, w)} ${r1(x)} ${r1(y)}z`;
};

/* ---- People and animals, around 0, 0 where they stand, 10 high ---- */

/** Someone in a long robe, with a staff when walking. */
export function person(cls: string, { staff = false, arms = '' as '' | 'up' | 'out', load = false, veil = false } = {}): string {
  let s = 'M-1.7 0C-2 -3.4 -1.5 -6 -.8 -7.3Q0 -7.9 .8 -7.3C1.5 -6 2 -3.4 1.9 0z';
  s += veil ? 'M-1.35 -6.2C-1.7 -9.4 -.9 -10.1 0 -10.1S1.7 -9.4 1.35 -6.2z' : 'M-1.15 -8.75a1.15 1.3 0 1 1 2.3 0a1.15 1.3 0 1 1 -2.3 0z';
  if (staff) s += 'M2.5 .2L3 -9.4l.45 0L2.95 .2zM.4 -6.6l2.5 .9 -.2 .8 -2.6 -.6z';
  if (arms === 'up') s += 'M-.8 -7L-3.2 -10.2l.7 -.45L-.1 -7.4zM.8 -7L3.2 -10.2l-.7 -.45L.1 -7.4z';
  if (arms === 'out') s += 'M.4 -6.9l3.5 1.1 -.2 .75 -3.6 -.45z';
  if (load) s += 'M-1.9 -11.6h3.8a.6 .6 0 0 1 .6 .6v.9a.6 .6 0 0 1 -.6 .6h-3.8a.6 .6 0 0 1 -.6 -.6v-.9a.6 .6 0 0 1 .6 -.6z';
  return path(s, cls);
}
/** A bearded man in a cloak, looking to the right, for people drawn large. `lit` is the light on the folds. */
export const elder = (cls: string, lit: string, { staff = false, arm = '' as '' | 'out' | 'up' } = {}) =>
  path('M-2.1 0C-2.3 -2.6 -2.1 -5 -1.4 -6.9C-1.1 -7.7 -.6 -8 0 -8C.8 -8 1.2 -7.4 1.4 -6.6C2 -4.5 2.3 -2.3 2.7 0C1.2 .3 -.9 .3 -2.1 0z', cls) +
  (staff ? path('M3.5 .3L3.3 -10.4q.3 -.5 .6 0L3.95 .3z', cls) : '') +
  path(arm === 'up' ? 'M.2 -7.6L3 -11.4l.8 .4C3.3 -9.4 2.3 -7.6 1.3 -5.8z' : arm === 'out' ? 'M.2 -7.5L5 -7.9l.2 .7C4 -6.7 2.6 -6.1 1.2 -5.2z' : staff ? 'M.3 -7.2L3.8 -6.3l-.1 .8C2.9 -5.2 1.9 -4.9 1.1 -4.5z' : '', cls) +
  path('M1.1 -7.2C1.7 -4.9 2 -2.5 2.2 .1L1.5 .2C1.4 -2.4 1.1 -4.9 .5 -7.4zM.1 -6.6C.5 -4.4 .6 -2.2 .6 .2L.2 .2C.1 -2.2 0 -4.3 -.2 -6.4zM-.9 -6.4C-1 -4.2 -1 -2 -.9 .2L-1.4 .1C-1.5 -2.2 -1.4 -4.4 -1.2 -6.2z', lit, 'opacity=".55"') +
  path('M-.6 -8.3C-.9 -9.4 -.3 -10.2 .5 -10.2C1.2 -10.2 1.6 -9.7 1.5 -9.1L1.75 -8.55 1.45 -8.45C1.55 -7.6 1.3 -7 .9 -6.3C.5 -6.9 0 -7.4 -.6 -8.3z', cls) +
  path('M1.2 -9.9C.5 -10.8 -.8 -10.5 -1 -9.3C-1.2 -8.2 -1.5 -7.4 -1.9 -6.4C-1.2 -6.5 -.6 -7 -.3 -7.8C0 -8.7 .5 -9.4 1.2 -9.9z', lit);
/** A crowd on the move along an edge. */
export function crowd(seed: number, pts: P[], from: number, to: number, n: number, h: number, cls: string): string {
  const d = dice(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = from + ((to - from) * (i + d.in(-0.3, 0.3))) / n;
    s += put(person(cls, { staff: d.next() < 0.3, load: d.next() < 0.15, veil: d.next() < 0.35 }), x, on(pts, x) + 1, (h / 10) * d.in(0.72, 1.06), { flip: d.next() < 0.25 });
  }
  return s;
}
/** A camel walking to the right, laden. */
export const camel = (cls: string, cloth = '') =>
  path(
    'M-5.6 -6.6C-6 -7.6 -5.2 -8.4 -4.2 -8.3C-3.2 -8.4 -2.6 -9 -1.9 -10C-1.2 -10.9 -.2 -10.9 .4 -9.9C.9 -9 1.6 -8.4 2.6 -8.3C3.6 -8.3 4 -8.9 4.3 -9.9C4.6 -11 4.8 -12 5.4 -12.5C6 -13 7 -13 7.8 -12.5L8.7 -12C9 -11.7 8.8 -11.3 8.4 -11.2L6.9 -11.1C6.3 -10.9 6.2 -10.2 6 -9.3C5.7 -7.7 5 -6.2 3.9 -5.5L4.1 -3.6 4.7 -1.8 5 -.3 5.4 0H4.2L3.6 -1.9 3.1 -3.4 3 -1.7 2.6 -.3 2.8 0H1.7L1.9 -2 1.8 -5C.4 -4.6 -1.6 -4.6 -2.9 -5L-3.4 -3.5 -3.1 -1.8 -2.9 -.3 -2.6 0H-3.8L-4.1 -1.9 -4.5 -3 -5.1 -1.7 -5.3 -.3 -5 0H-6.2L-6 -2 -5.4 -4z',
    cls,
  ) + (cloth && path('M-3.2 -8.9L-.8 -10.9 1.6 -8.9 1.9 -6.4H-3.3z', cloth));
/** A sheep, grazing or looking up. */
export const sheep = (wool: string, dark: string, grazing = true) =>
  path('M-3.6 -1.2L-3.4 1.4h.7L-2.3 -1zM-1.7 -1L-1.6 1.4h.7L-.7 -1zM1.2 -1l.1 2.4h.7L2.3 -1zM2.7 -1.2l.2 2.6h.7L3.8 -1.4z', dark) +
  path(grazing ? 'M4 -3.6C5 -3.8 6 -2.9 6.4 -1.6C6.7 -.6 6.3 -.1 5.6 -.3C4.6 -.6 3.8 -1.6 3.6 -2.4z' : 'M3.4 -4.6C3.6 -5.9 4.8 -6.6 5.8 -6.2L7.2 -5.4C7.5 -5 7.1 -4.5 6.6 -4.4L5 -3.7z', dark) +
  path('M-4.4 -2.6a1.7 1.7 0 0 1 .6 -2.6a1.8 1.8 0 0 1 2.8 -1.2a1.9 1.9 0 0 1 3 -.1a1.8 1.8 0 0 1 2.5 1.6a1.7 1.7 0 0 1 -.2 2.9a1.7 1.7 0 0 1 -2.4 1.1a1.8 1.8 0 0 1 -2.6 .1a1.8 1.8 0 0 1 -2.4 -.3a1.5 1.5 0 0 1 -1.3 -1.5z', wool);
/** Birds far away: two wings. */
export const bird = (x: number, y: number, s: number) =>
  `M${r1(x)} ${r1(y)}C${r1(x - s * 0.3)} ${r1(y - s * 0.42)} ${r1(x - s * 0.7)} ${r1(y - s * 0.4)} ${r1(x - s)} ${r1(y - s * 0.12)}C${r1(x - s * 0.66)} ${r1(y - s * 0.22)} ${r1(x - s * 0.32)} ${r1(y - s * 0.12)} ${r1(x)} ${r1(y + s * 0.16)}C${r1(x + s * 0.32)} ${r1(y - s * 0.12)} ${r1(x + s * 0.66)} ${r1(y - s * 0.22)} ${r1(x + s)} ${r1(y - s * 0.12)}C${r1(x + s * 0.7)} ${r1(y - s * 0.4)} ${r1(x + s * 0.3)} ${r1(y - s * 0.42)} ${r1(x)} ${r1(y)}z`;

/* ---- What people build ---- */

/** A nomad's tent with its ropes and an opening that may be lit. */
export const tent = (x: number, y: number, w: number, side: string, front: string, inside = '') => {
  const h = w * 0.46;
  return (
    path(`M${r1(x - w * 0.5)} ${r1(y)}L${r1(x - w * 0.36)} ${r1(y - h * 0.62)}Q${r1(x - w * 0.26)} ${r1(y - h * 0.74)} ${r1(x - w * 0.18)} ${r1(y - h)}Q${r1(x)} ${r1(y - h * 0.8)} ${r1(x + w * 0.18)} ${r1(y - h * 0.96)}Q${r1(x + w * 0.27)} ${r1(y - h * 0.7)} ${r1(x + w * 0.37)} ${r1(y - h * 0.58)}L${r1(x + w * 0.5)} ${r1(y)}z`, side) +
    path(`M${r1(x - w * 0.5)} ${r1(y)}L${r1(x - w * 0.36)} ${r1(y - h * 0.62)}Q${r1(x - w * 0.26)} ${r1(y - h * 0.74)} ${r1(x - w * 0.18)} ${r1(y - h)}L${r1(x - w * 0.04)} ${r1(y)}z`, front) +
    (inside && path(`M${r1(x - w * 0.3)} ${r1(y)}L${r1(x - w * 0.2)} ${r1(y - h * 0.66)}L${r1(x - w * 0.13)} ${r1(y)}z`, inside)) +
    path(`M${r1(x - w * 0.36)} ${r1(y - h * 0.62)}L${r1(x - w * 0.62)} ${r1(y + 1)}M${r1(x + w * 0.37)} ${r1(y - h * 0.58)}L${r1(x + w * 0.63)} ${r1(y + 1)}`, side.replace('f', 'l'), 'stroke-width=".7"')
  );
};
/** The joints between the stones of a wall: rows, with upright joints in changing places. */
export function courses(seed: number, x: number, y: number, w: number, h: number, row: number, skip = 0.35): string {
  const d = dice(seed);
  let s = '';
  for (let i = 1; i * row < h; i++) s += `M${r1(x)} ${r1(y + i * row)}h${r1(w)}`;
  for (let i = 0; i * row < h; i++) for (let k = x + row * (i % 2 ? 0.9 : 1.8); k < x + w - 1; k += row * d.in(1.5, 2.3)) if (d.next() > skip) s += `M${r1(k)} ${r1(y + i * row)}v${r1(Math.min(row, h - i * row))}`;
  return s;
}
/** Battlements on top of a wall, from left to right. */
export function teeth(x: number, y: number, w: number, tooth: number): string {
  const n = Math.max(1, Math.round((w / tooth - 1) / 2));
  const t = w / (n * 2 + 1);
  let s = `M${r1(x)} ${r1(y + 1)}`;
  for (let i = 0; i <= n; i++) s += `V${r1(y - t * 0.95)}h${r1(t)}V${r1(y)}${i < n ? `h${r1(t)}` : ''}`;
  return s + 'z';
}
/** Flat-roofed houses heaped up a slope, some with light in the window. */
export function houses(seed: number, pts: P[], from: number, to: number, rows: number, size: number, tones: [string, string, string], lights = 0.35): string {
  const d = dice(seed);
  let s = '';
  for (let r = rows - 1; r >= 0; r--) {
    for (let x = from + r * size * 0.55; x < to - r * size * 0.55; ) {
      const w = size * d.in(0.7, 1.35);
      const h = size * d.in(0.75, 1.3);
      const y = on(pts, x + w / 2) - r * size * 0.72 + 2;
      s += box(x, y - h, w, h + 4, tones[0]) + path(`M${r1(x + w * 0.62)} ${r1(y - h)}h${r1(w * 0.38)}v${r1(h + 4)}h${r1(-w * 0.38)}z`, tones[1]);
      if (d.next() < 0.4) s += box(x + w * 0.12, y - h - size * 0.16, w * 0.34, size * 0.18, tones[0]);
      const lit = d.next() < lights;
      const [wx, wy] = [x + w * d.in(0.16, 0.36), y - h * d.in(0.55, 0.72)];
      s += path(`M${r1(wx)} ${r1(wy + size * 0.24)}v${r1(-size * 0.17)}a${r1(size * 0.08)} ${r1(size * 0.09)} 0 0 1 ${r1(size * 0.16)} 0v${r1(size * 0.17)}z`, lit ? 'fg' : tones[2]);
      x += w * d.in(0.86, 1.02);
    }
  }
  return s;
}
/** A flame, 10 high, from 0, 0 upwards. */
export const flame = (cls: string, inner = '') =>
  path('M0 0C-2.9 0 -3.7 -2.4 -2.8 -4.6C-2.2 -6 -1.2 -6.8 -.9 -8.2C-.7 -9 -.8 -9.5 -.6 -10C1 -8.8 1.5 -7.4 1.6 -6.2C1.9 -6.6 2 -7 2 -7.4C3.2 -5.8 3.7 -4.2 3.3 -2.6C2.9 -.9 1.6 0 0 0z', cls) + (inner && path('M0 -.4C-1.5 -.4 -2 -1.8 -1.5 -3C-1.1 -4 -.3 -4.6 -.1 -5.8C1 -4.8 1.7 -3.4 1.5 -2.1C1.3 -1 .8 -.4 0 -.4z', inner));
