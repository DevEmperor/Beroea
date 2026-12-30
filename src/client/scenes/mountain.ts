import type { Way } from '../lib/climb.ts';
import { bird, box, bush, circle, courses, cypress, dice, flame, grass, group, H, land, line, on, oval, path, put, ridge, sheep, stars, stones, teeth, tent, tree, veil, type Layer, type P, type Paint } from './kit.ts';

/**
 * The mountain on "Gruppe" with the way up to the city. Unlike the pictures of the months it is drawn for the
 * very size of its box, because the way has to fit it. `scale`: pixels per unit. Its lower edge is y = 300.
 */
export function mountain(k: Paint, way: Way, scale: number): Layer[] {
  const w = way.w / scale;
  const top = H - way.h / scale;
  const unit = ([x, y]: [number, number]): P => [x / scale, H - (way.h - y) / scale];
  const pts = way.pts.map(unit);
  const [sx, sy] = pts[pts.length - 1];
  const high = H - sy;
  const d = dice(way.wide ? 812 : 807);

  // How far a spot is from the way. What grows must not stand on it.
  const off = (x: number, y: number) => Math.min(...pts.filter((_, i) => i % 3 === 0).map(([px, py]) => Math.hypot(px - x, (py - y) * 1.5)));

  /** The way as an area: wide in front, narrow at the top. */
  const band = (from: number, to: number, down: number) => {
    const wide = (i: number) => from + (to - from) * (i / (pts.length - 1)) ** 0.8;
    const side = (dir: number) =>
      pts.map(([x, y], i): P => {
        const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const r = (wide(i) / 2) * (1 + 0.16 * Math.sin(i * 0.9 + dir));
        // Seen from the front it is flatter than it is wide.
        return [x + (-(b[1] - a[1]) / l) * r * dir, y + ((b[0] - a[0]) / l) * r * dir * 0.62 + down];
      });
    return line([...side(1), ...side(-1).reverse()]) + 'z';
  };

  const back = ridge(811, sy + high * 0.4, high * 0.09, { length: 130, to: w });
  const mid = ridge(812, sy + high * 0.56, high * 0.08, { length: 100, to: w });
  const front = ridge(813, H - 7, 5, { length: 90, to: w });

  // The camp above the first stretch of the way, where everyone sets out in a new month.
  const c = way.wide ? 1.25 : 1;
  const [cx, cy] = [w * (way.wide ? 0.13 : 0.17), pts[0][1] - (pts[0][1] - sy) * (way.wide ? 0.15 : 0.12)];

  // The mountain: a level place on top for the city, then ever wider down to the foot.
  const level = 44 * (way.wide ? 1.2 : 1.05);
  const half = (t: number) => level + w * 0.92 * t ** 1.12;
  const deep = (x: number) => (Math.max(0, Math.abs(x - sx) - level) / (w * 0.92)) ** (1 / 1.12);
  const edge = ridge(817, (x) => sy + 2 + high * deep(x) + (Math.abs(x - sx) < level ? 0 : 4), 7, { length: 44, octaves: 5, step: 4, to: w }).map(([x, y]): P => [x, Math.abs(x - sx) < level ? sy + 2 : y]);
  const inside = k.clip(`<path d="${line(edge)}V${H + 2}H0z"/>`);
  const bend = Array.from({ length: 9 }, () => d.in(-0.07, 0.07));
  // The ridge that comes towards us, and a point `q` of the way from it to the outline (-1 left, 1 right).
  const crest = (t: number) => {
    const i = Math.min(7, Math.floor(t * 8));
    return sx + w * (0.02 + 0.1 * t + (bend[i] + (bend[i + 1] - bend[i]) * (t * 8 - i)) * (0.3 + t));
  };
  const at = (t: number, q: number): P => [crest(t) + (sx + Math.sign(q) * half(t) - crest(t)) * Math.abs(q), sy + high * t];
  /** A gully: sharp on one side, worn away on the other. */
  const gully = (q: number, from: number, to: number, wide: number) => {
    const a: P[] = [];
    const b: P[] = [];
    for (let i = 0; i <= 11; i++) {
      const t = from + ((to - from) * i) / 11;
      const [x, y] = at(t, q + Math.sin(i * 1.4 + q * 9) * 0.02);
      a.push([x, y]);
      b.push([x + wide * Math.sin((Math.PI * (i + 0.2)) / 11.6) * (i % 2 ? 1.2 : 0.7) * (0.45 + t), y + 2]);
    }
    return line([...a, ...b.reverse()]) + 'z';
  };
  let shade = '';
  let dark = '';
  let lit = '';
  const folds = way.wide ? 9 : 7;
  for (let i = 0; i < folds; i++) {
    const q = (i + d.in(0.3, 0.7)) / folds;
    const from = 0.03 + q * 0.16 + d.in(0, 0.12);
    shade += gully(-q, from, from + d.in(0.4, 0.8), w * d.in(0.05, 0.085)) + gully(-q * 0.8 - 0.1, from + 0.3, from + 0.95, w * d.in(0.04, 0.07));
    dark += gully(-q - 0.02, from + 0.14, from + d.in(0.4, 0.75), w * d.in(0.015, 0.035)) + gully(q + 0.05, from + 0.1, from + d.in(0.4, 0.75), w * d.in(0.02, 0.04));
    lit += gully(q, from + 0.02, from + d.in(0.35, 0.75), w * d.in(0.03, 0.06)) + gully(-q + 0.06, from + 0.04, from + d.in(0.2, 0.5), w * d.in(0.012, 0.03));
  }
  const spine = Array.from({ length: 30 }, (_, i): P => at(i / 29, 0));
  const rock =
    path(`${line(edge)}V${H + 2}H0z`, '', k.down(sy, sy + high * 0.8, [[4], [3, 1, 0.22], [3]])) +
    group(path(line([[sx + 4, sy], ...spine, [w + 9, H + 4], [w + 9, sy]]) + 'z', 'f2') + path(shade, 'f2', 'opacity=".5"') + path(dark, 'f1', 'opacity=".42"') + path(lit, 'f4', 'opacity=".34"'), inside);

  // Trees, dense at the foot, small and few further up.
  const plants: { y: number; s: string }[] = [];
  for (let i = 0; i < (way.wide ? 260 : 170); i++) {
    const t = d.next() ** 0.72;
    const [x, y] = [d.in(-4, w + 4), sy + high * (0.3 + t * 0.66)];
    const h = 4 + t * t * 19;
    const kind = d.next();
    const seed = 2000 + i;
    if (off(x, y - h * 0.4) < h * 0.62 + 9 || Math.abs(x - sx) > half((y - sy) / high) - 8 || (Math.abs(x - cx - 20) < 58 * c && Math.abs(y - cy) < 16)) continue;
    plants.push({ y, s: kind < 0.36 ? cypress(x, y, h * 1.25, 'f1') : kind < 0.78 ? tree(seed, x, y, h, 'f1', { lit: 'f2', lean: d.in(-0.08, 0.08) }) : bush(seed, x, y, h * 0.8, 'f1') });
  }
  plants.sort((a, b) => a.y - b.y);

  // The city on the summit.
  const wall = 38;
  const tower = (x: number, y: number, tw: number, th: number) => box(x - tw / 2, y - th, tw, th, 'f4') + box(x, y - th, tw / 2, th, 'f3') + path(teeth(x - tw / 2 - 0.6, y - th, tw + 1.2, 1.5), 'f4');
  const city =
    box(-15, -31, 30, 24, '', k.down(-31, -7, [['g'], [5]])) + box(3, -31, 12, 24, 'f4', 'opacity=".55"') + path('M-17.4 -31L0 -40.4 17.4 -31z', 'fg') + path('M-17.4 -31L0 -40.4 17.4 -31zM-15 -28.6H15', 'l4', 'fill="none" stroke-width=".7"') + [-11, -5.6, 5.6, 11].map((x) => box(x - 1, -28, 2, 20, 'f6')).join('') + path('M-2.6 -7V-19a2.6 2.8 0 0 1 5.2 0V-7z', 'f3') +
    [[-30, -9, 9, 8], [-23, -9, 8, 12], [20, -9, 8, 11], [27, -9, 9, 7], [-16, -8, 7, 7], [14, -8, 7, 6]].map(([x, y, bw, bh]) => box(x - bw / 2, y - bh, bw, bh, 'f5') + box(x + bw * 0.14, y - bh, bw * 0.36, bh, 'f4') + box(x - bw * 0.26, y - bh * 0.66, 1.3, 2, 'fg')).join('') +
    box(-wall, -9.6, wall * 2, 13, '', k.down(-10, 4, [[5], [4], [3]])) + path(teeth(-wall, -9.6, wall * 2, 1.7), 'f5') + path(courses(814, -wall, -9.6, wall * 2, 13, 2.6), 'l3', 'fill="none" stroke-width=".4" opacity=".7"') +
    tower(-wall, 3.4, 8, 19) + tower(-15, 3.4, 7, 16) + tower(15, 3.4, 7, 16) + tower(wall, 3.4, 8, 19) + path('M-4.6 3.8V-3.4a4.6 5 0 0 1 9.2 0V3.8z', 'fg') + [-38, -15, 15, 38].map((x) => box(x - 2.2, -8, 1.2, 2.6, 'fg')).join('');

  const night = stars(815, way.wide ? 110 : 80, (sy - top) * 1.25 + 60, 0, w);
  const down = (s: string) => group(s, `transform="translate(0 ${top.toFixed(1)})"`);

  return [
    { s: box(0, top, w, H - top, '', k.down(top, sy + high * 0.55, [[1], [2, 1, 0.34], [3, 1, 0.62], [4, 1, 0.84], [5]])) + down(night[0]) },
    { s: down(night[1]), move: 'twinkle', time: 4 },
    { s: down(night[2]), move: 'twinkle', time: 5.5, wait: 2 },
    { s: k.beams(sx, sy - 10, high * 0.95, 19, -112, 112, 0.34), move: 'shine', time: 7 },
    { s: k.glow(sx, sy - 12, high * 0.62, 0.8) },
    { s: k.far(back, 4, 5, sy + high * 0.3, sy + high * 0.75) + k.far(mid, 3, 4, sy + high * 0.46, sy + high * 0.95) },
    { s: k.puff(816, w * (way.wide ? 0.5 : 0.16), sy + high * 0.3, 92, [5, 'g'], 0.5) + veil(w * 0.94, sy + high * 0.2, 130, 7, 'fg', 'opacity=".4"') + veil(w * 0.3, sy + high * 0.12, 120, 5, 'fg', 'opacity=".28"'), move: 'drift', time: 26 },
    {
      s:
        rock +
        box(0, sy + high * 0.3, w, high, '', k.down(sy + high * 0.3, H, [[1, 0], [1, 0.38, 0.55], [0, 0.82]])) +
        plants.filter((p) => p.y < sy + high * 0.6).map((p) => p.s).join('') +
        // The way, cut into the slope.
        path(band(22, 7, 3), 'f0', 'opacity=".42"') + path(band(16.5, 4.4, 0), '', k.down(sy, H, [['g'], [6, 1, 0.3], [5, 1, 0.75], [4]])) +
        path(stones(818, pts.map(([x, y]): P => [x, y + 5]).slice(0, 44).sort((a, b) => a[0] - b[0]), 26, 2.6, 0, w * 0.86), 'f3') +
        plants.filter((p) => p.y >= sy + high * 0.6).map((p) => p.s).join(''),
    },
    { s: put(city, sx, sy, way.wide ? 1.2 : 1.05) + k.glow(sx, sy + 2, 26, 0.5) },
    { s: tent(cx, cy, 34 * c, 'f3', 'f5', 'f0') + tent(cx + 34 * c, cy - 8 * c, 26 * c, 'f2', 'f4') + [[-1, 0], [5, 1.5], [11, 0.4]].map(([x, y], i) => put(sheep('f6', 'f1', i !== 1), cx + (52 + x * 1.7) * c, cy + (2 + y * 2) * c, 0.82 * c, { flip: i === 1 })).join('') + oval(cx + 2 * c, cy + 5.4 * c, 5, 1.2, 'f0') + k.glow(cx + 2 * c, cy + 2, 30 * c, 0.5) },
    { s: put(flame('fg'), cx + 2 * c, cy + 5 * c, 0.72 * c), move: 'flicker', at: [cx + 2 * c, cy + 5 * c], time: 2.6 },
    { s: path(bird(w * 0.36, sy + high * 0.16, 6) + bird(w * 0.4, sy + high * 0.2, 4.6) + bird(w * 0.31, sy + high * 0.21, 4), 'f1', 'opacity=".8"'), move: 'glide', time: 16 },
    { s: land(front, 'f0') + path(grass(819, front, way.wide ? 130 : 70, 13, 0, w), 'f0') + circle(-20, on(front, 0), 1, 'f0') },
  ];
}
