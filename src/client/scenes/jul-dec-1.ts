// July to December of the first year. What each picture shows is read in its month.
import { bird, box, bush, circle, courses, cypress, dice, flame, glitter, grass, houses, moon, on, oval, palm, path, person, put, ridge, sheep, smoke, soft, stars, stones, teeth, tree, veil, type P, type Scene } from './kit.ts';

/** The ark of the covenant on the shoulders of its bearers, 10 high. */
const ark = (dark: string, gold: string) =>
  path('M-12 -7.9h24v.7h-24z', gold) +
  path('M-3.6 -11.6h7.2v3.9h-7.2z', gold) + path('M-4 -12.3h8v.8h-8zM-3.9 -8h7.8v.6h-7.8z', gold) +
  path('M-2.8 -12.3C-3.2 -13.4 -2.9 -14.4 -2.2 -14.8C-1.6 -14.2 -.6 -14.6 -.1 -15.6C0 -14 -.8 -13 -1.8 -12.3zM2.8 -12.3C3.2 -13.4 2.9 -14.4 2.2 -14.8C1.6 -14.2 .6 -14.6 .1 -15.6C0 -14 .8 -13 1.8 -12.3z', gold) +
  path('M-3 -11h6v2.7h-6z', dark, 'opacity=".25"') +
  [-9.6, -6, 6, 9.6].map((x) => put(person(dark), x, 0, 0.95)).join('');
/** Someone blowing a ram's horn. */
const horn = (c: string, g: string) => person(c) + path('M.6 -8.4C2 -8 3.2 -8.6 4 -10.4L5.3 -9.9C4.6 -7.8 2.6 -6.9 .7 -7.6z', g) + path('M.3 -6.8L2.5 -7.9l.4 .6L.7 -5.8z', c);
const soldier = (c: string, g: string) => person(c) + path('M2.4 .2V-13.4l.5 -1.6 .5 1.6V.2z', c) + oval(-0.9, -4.4, 1.7, 2.1, g);

/** One ear of corn on its stalk, `h` high, that bends to the side. */
const ear = (seed: number, x: number, y: number, h: number, bend: number): string => {
  const d = dice(seed);
  const [tx, ty] = [x + bend, y - h];
  let s = `M${(x - 0.9).toFixed(1)} ${y}Q${x} ${(y - h * 0.6).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}l.9 .3Q${(x + 1.6).toFixed(1)} ${(y - h * 0.55).toFixed(1)} ${(x + 0.9).toFixed(1)} ${y}z`;
  const long = Math.min(34, h * 0.36);
  const lean = Math.atan2(bend * 0.95, h * 0.4);
  const [dx, dy] = [Math.sin(lean), -Math.cos(lean)];
  const w = long * 0.17;
  for (let i = 0; i < 8; i++) {
    const at = (i / 8) * long;
    const k = 1 - Math.abs(i - 3) * 0.09;
    for (const side of [-1, 1]) {
      const [px, py] = [tx + dx * at, ty + dy * at];
      const [ox, oy] = [-dy * side, dx * side];
      s += `M${px.toFixed(1)} ${py.toFixed(1)}q${(ox * w * k + dx * w * 0.4).toFixed(1)} ${(oy * w * k + dy * w * 0.4).toFixed(1)} ${(ox * w * 0.55 + dx * w * 1.9).toFixed(1)} ${(oy * w * 0.55 + dy * w * 1.9).toFixed(1)}q${(-ox * w * 0.6 - dx * w * 0.4).toFixed(1)} ${(-oy * w * 0.6 - dy * w * 0.4).toFixed(1)} ${(-ox * w * 0.55 - dx * w * 1.9).toFixed(1)} ${(-oy * w * 0.55 - dy * w * 1.9).toFixed(1)}z`;
      const l = long * d.in(0.5, 0.8);
      if (i % 2) s +=`M${(px + ox * w * 0.5).toFixed(1)} ${(py + oy * w * 0.5 + dy * w).toFixed(1)}l${(dx * l + ox * l * 0.22).toFixed(1)} ${(dy * l + oy * l * 0.22).toFixed(1)} ${(-dx * l - ox * l * 0.22 + 0.5).toFixed(1)} ${(-dy * l - oy * l * 0.22 + 0.4).toFixed(1)}z`;
    }
  }
  return s;
};
/** A sheaf, bound in the middle, 10 high. */
const sheaf = (c: string, lit: string, band: string) =>
  path('M-3.4 0C-2.8 -2.4 -1.6 -3.8 -1.5 -5C-1.8 -6.6 -3.6 -8 -4.8 -9.4L-3 -9.2 -3 -10.6 -1.6 -9.6 -1 -11.2 0 -9.8 1.2 -11.2 1.6 -9.5 3.2 -10.4 3 -9 4.8 -9.2C3.6 -8 1.8 -6.6 1.5 -5C1.6 -3.8 2.8 -2.4 3.4 0z', c) +
  path('M-.4 0L-.3 -5C-.8 -7 -1.6 -8.6 -1.6 -9.6L0 -9.8C.2 -8 .4 -6.4 .4 -5L1 0zM-2.6 0L-1 -4.6 -.8 -4.6 -1.8 0z', lit) + path('M-1.7 -5.5h3.4v1h-3.4z', band);

/** A lyre as David played it, 10 high. */
const lyre = (c: string, strings: string) =>
  path('M-3 0C-4.6 -1.2 -4.8 -3 -4.2 -5C-3.7 -6.8 -4.2 -8.4 -5.6 -9.6L-4.6 -10.6C-2.8 -9 -2.4 -7 -2.9 -5C-3.2 -3.6 -3 -2.6 -2 -2H2C3 -2.6 3.2 -3.6 2.9 -5C2.4 -7 2.8 -9 4.6 -10.6L5.6 -9.6C4.2 -8.4 3.7 -6.8 4.2 -5C4.8 -3 4.6 -1.2 3 0zM-5 -9.2L5 -9.2 5 -8.3 -5 -8.3z', c) +
  path('M-1.9 -8.6V-1.6M-1.1 -8.6V-1.6M-.4 -8.6V-1.6M.4 -8.6V-1.6M1.1 -8.6V-1.6M1.9 -8.6V-1.6', strings, 'fill="none" stroke-width=".22"');

const scenes: Scene[] = [
  {
    text: 'Die Mauern von Jericho',
    ref: 'Josua 6',
    tile: [540, 88, 200],
    draw(k) {
      const back = ridge(101, 158, 34, { length: 100 });
      const mid = ridge(102, 194, 12, { length: 150 });
      const plain = ridge(103, 240, 5, { length: 170 });
      const front = ridge(104, (x) => 284 + 6 * Math.sin(x / 100 + 2), 4, { length: 110 });
      const mound: P[] = Array.from({ length: 41 }, (_, i) => [400 + i * 11, 246 - 22 * Math.sin((Math.PI * i) / 40) ** 0.7]);
      const tower = (x: number, y: number, w: number, h: number) =>
        box(x, y - h, w, h, 'f3') + box(x + w * 0.62, y - h, w * 0.38, h, 'f2') + box(x - 2, y - h - 5, w + 4, 6, 'f3') + box(x + w * 0.62, y - h - 5, w * 0.38 + 2, 6, 'f2') + path(teeth(x - 2, y - h - 5, w + 4, 4), 'f3') +
        path(courses(x, x, y - h, w, h, 7, 0.45), 'l1', 'fill="none" stroke-width=".7" opacity=".45"') + path(`M${x + w * 0.36} ${y - h * 0.62}v-6a2.4 2.6 0 0 1 4.8 0v6z`, 'f0');
      const wall = (x: number, y: number, w: number, h: number, seed: number) =>
        box(x, y - h, w, h, '', k.down(y - h, y, [[4], [3]])) + path(teeth(x, y - h, w, 5.4), 'f4') + path(courses(seed, x, y - h + 3, w, h - 3, 7.4, 0.3), 'l2', 'fill="none" stroke-width=".8" opacity=".5"') + box(x, y - h + 1, w, 2, 'f5', 'opacity=".7"');
      // Where the wall gives way.
      const d = dice(105);
      let blocks = '';
      let falling = '';
      for (let i = 0; i < 46; i++) {
        const t = d.next();
        const s = d.in(4, 11);
        const x = 676 + t * 92;
        const y = 238 + d.in(-14, 10) - Math.sin(t * Math.PI) * 13;
        blocks += path(`M${x.toFixed(1)} ${y.toFixed(1)}l${s.toFixed(1)} ${(-s * d.in(-0.3, 0.5)).toFixed(1)} ${(s * 0.2).toFixed(1)} ${(s * 0.7).toFixed(1)} ${(-s).toFixed(1)} ${(s * d.in(-0.2, 0.4)).toFixed(1)}z`, d.pick(['f3', 'f4', 'f2', 'f2']));
      }
      for (let i = 0; i < 13; i++) {
        const s = d.in(5, 10);
        falling += put(box(-s / 2, -s / 3, s, s * 0.66, d.pick(['f3', 'f4', 'f2'])), 676 + d.in(0, 88), d.in(150, 210), 1, { turn: d.in(-60, 60) });
      }
      const gap = 'M688 238L684 214 693 206 689 190 697 178 706 184 712 200 724 208 732 222 744 214 752 196 757 188 757 240z';
      return [
        { s: k.sky(2, 3, 4, 6) + k.glow(566, 118, 230, 0.85) + circle(566, 118, 40, 'fg') + veil(470, 60, 190, 6, 'f6', 'opacity=".45"') + veil(700, 78, 160, 5, 'f6', 'opacity=".4"') + veil(250, 90, 260, 7, 'f5', 'opacity=".4"') + veil(560, 124, 120, 4, 'f5', 'opacity=".5"') },
        {
          s:
            k.far(back, 4, 5, 128, 210, false) + k.far(mid, 3, 4, 184, 244) + k.mist(180, 240, 6, 0.35) +
            // Upper town with its own wall and the king's house.
            box(520, 160, 160, 60, 'f3') + houses(106, [[500, 184], [700, 184]], 512, 690, 3, 15, ['f4', 'f3', 'f1'], 0.4) +
            box(578, 116, 44, 40, 'f4') + box(606, 116, 16, 40, 'f3') + path(teeth(576, 116, 48, 4.6), 'f4') + path('M586 142v-9a3 3.4 0 0 1 6 0v9zM597 142v-9a3 3.4 0 0 1 6 0v9z', 'f1') + path('M600 104V90M600 91l13 3.5 -13 3.5z', 'l2', 'stroke-width="1.2" style="fill:var(--tg)"') +
            path(soft(mound) + 'V300H400z', '', k.down(222, 270, [[2], [1]])) +
            wall(440, 232, 72, 40, 1) + wall(534, 229, 62, 42, 2) + wall(616, 228, 72, 42, 3) + wall(757, 236, 50, 40, 4) + path('M688 228V186l5 4 -4 9 6 8 -5 12 6 11z', 'f3') +
            path(gap, 'f1', 'opacity=".55"') + tower(424, 238, 22, 62) + tower(510, 232, 25, 66) + tower(594, 230, 25, 68) + tower(800, 242, 22, 58) +
            // The house on the wall, and the cord in its window.
            box(640, 172, 27, 28, 'f5') + box(657, 172, 10, 28, 'f4') + box(638, 169, 31, 4, 'f4') + path('M646 188v-7a3.2 3.4 0 0 1 6.4 0v7z', 'fg') + path('M649 188Q651 200 648 210T650 226', 'lg', 'fill="none" stroke-width="1.3"') +
            // The gate, shut.
            path('M556 230v-19a10 10.5 0 0 1 20 0v19z', 'f1') + path('M566 200v30M556 212h20M556 221h20', 'l3', 'fill="none" stroke-width=".8" opacity=".6"') +
            blocks,
        },
        { s: falling, move: 'tremble', time: 3.6 },
        { s: smoke(107, 722, 226, 96, 30, 22, ['f4', 'f5', 'f6'], [-0.1, -0.2]) + smoke(108, 694, 212, 30, 26, 8, ['f5', 'f6', 'fg'], [-0.1, -0.2]), move: 'drift', time: 14 },
        {
          s:
            k.far(plain, 2, 1, 236, 292) + palm(4, 428, 250, 62, 'f1', 0.1) + palm(5, 402, 254, 74, 'f0', -0.12) + palm(6, 838, 254, 66, 'f0', 0.12) + palm(7, 866, 252, 48, 'f1', -0.08) + palm(8, 210, 250, 56, 'f1', 0.12) + palm(9, 176, 256, 72, 'f0', -0.08) + bush(3, 420, 256, 34, 'f0') + bush(4, 852, 258, 40, 'f0') + bush(5, 196, 258, 40, 'f0') +
            [0, 1, 2, 3, 4, 5, 6].map((i) => put(horn('f0', 'fg'), 586 + i * 15, 268 + (i % 2) * 1.6, 1.75)).join('') + put(ark('f0', 'fg'), 540, 270, 1.85) +
            [0, 1, 2, 3, 4, 5, 6, 7].map((i) => put(soldier('f0', 'f4'), 500 - i * 14.5, 269 + (i % 2) * 2, 1.7)).join('') + [0, 1, 2, 3, 4].map((i) => put(soldier('f0', 'f4'), 700 + i * 15, 269 + (i % 2) * 2, 1.7)).join(''),
        },
        { s: k.far(front, 0, 0, 276, 300) + path(stones(109, front, 30, 8), 'f0') + path(grass(110, front, 90, 11), 'f0') },
      ];
    },
  },
  {
    text: 'Rut liest Ähren auf',
    ref: 'Rut 2',
    tile: [508, 92, 204],
    draw(k) {
      const far = ridge(121, 168, 22, { length: 130 });
      const town = ridge(122, (x) => 190 - 30 * Math.exp(-(((x - 452) / 74) ** 2)), 6, { length: 140 });
      const field = ridge(123, (x) => 204 + 5 * Math.sin(x / 150), 2, { length: 160 });
      const near = ridge(124, (x) => 246 + 7 * Math.sin(x / 110 + 1), 2, { length: 160 });
      const front = ridge(125, 288, 4, { length: 90 });
      const d = dice(126);
      // Standing corn: the far edge, then rows of stubble that run towards us.
      let standing = '';
      for (let x = 660; x < 905; x += 2.6) {
        const y = on(field, Math.min(899, x)) + 12;
        const h = 22 + d.in(-3, 4) + (x - 660) * 0.045;
        standing += `M${x.toFixed(1)} ${y.toFixed(1)}l${d.in(-1, 1).toFixed(1)} ${(-h * 0.72).toFixed(1)}q-1.6 -3 .2 -6.6q2 3.4 .7 6.6l.4 ${(h * 0.72).toFixed(1)}z`;
      }
      let rows = '';
      for (let i = -16; i < 26; i++) {
        const [a, b] = [480 + i * 16, 330 + i * 62];
        rows += `M${a} ${on(field, Math.max(0, Math.min(899, a))).toFixed(1)}L${b} 300`;
      }
      let stubble = '';
      for (let i = 0; i < 520; i++) {
        const t = d.next() ** 0.8;
        const y = 208 + t * 66;
        const h = 1.6 + t * 6.5;
        const x = d.in(0, 900);
        stubble += `M${x.toFixed(1)} ${y.toFixed(1)}l${d.in(-1.4, 1.4).toFixed(1)} ${(-h).toFixed(1)}`;
      }
      const sheaves: [number, number, number][] = [[420, 218, 1.5], [452, 214, 1.3], [392, 222, 1.6], [560, 214, 1.35], [640, 222, 1.9], [664, 224, 1.8], [322, 224, 1.8], [244, 226, 1.9], [160, 222, 1.7], [520, 246, 3], [488, 250, 3.1], [286, 252, 3.2], [100, 244, 2.8]];
      const front2: [number, number, number][] = [];
      for (let x = -4; x < 900; x += d.in(9, 17)) {
        // Lower in the middle, where one looks through to the field.
        const open = Math.exp(-(((x - 590) / 175) ** 4));
        front2.push([x, (92 + d.in(-16, 26)) * (1 - open * 0.66), d.in(-6, 14) * (1 - open * 0.5)]);
      }
      const corn = (list: typeof front2, y: number, s: number) => list.map(([x, h, b], i) => ear(i + s, x, y, h, b)).join('');
      return [
        { s: k.sky(3, 4, 5, 6) + k.glow(668, 116, 270, 0.95) + circle(668, 116, 47, 'fg') + veil(596, 70, 170, 6, 'fg', 'opacity=".4"') + veil(760, 88, 150, 5, 'fg', 'opacity=".35"') + veil(330, 62, 260, 8, 'f6', 'opacity=".45"') + veil(120, 96, 200, 6, 'f6', 'opacity=".4"') },
        { s: k.puff(127, 250, 96, 110, [5, 'g'], 0.5) + k.puff(128, 812, 60, 120, [5, 'g'], 0.55), move: 'drift', time: 30 },
        {
          s:
            k.far(far, 4, 5, 150, 206) + k.far(town, 3, 4, 160, 214) + houses(129, town, 408, 498, 2, 10, ['f5', 'f4', 'f2'], 0.15) + cypress(398, on(town, 398) + 2, 22, 'f2') + cypress(391, on(town, 391) + 2, 17, 'f2') + cypress(507, on(town, 507) + 2, 20, 'f2') + tree(131, 530, on(town, 530) + 4, 22, 'f2') + tree(132, 366, on(town, 366) + 4, 24, 'f2') +
            k.far(field, 5, 3, 200, 262) + path(rows, 'l3', 'fill="none" stroke-width="1.4" opacity=".3"') + path(stubble, 'lg', 'fill="none" stroke-width=".9" opacity=".5"') +
            path(standing, 'f4') + path(standing, 'f2', 'opacity=".5" transform="translate(4 9)"') + path(standing, 'f3', 'transform="translate(-3 17)"') +
            sheaves.map(([x, y, s]) => put(sheaf('f3', 'f5', 'f1'), x, y, s)).join('') +
            // The reapers, further off.
            put(person('f1', { arms: 'out' }), 634, 226, 2.1) + path('M642 212q6 -4 8 2', 'l1', 'fill="none" stroke-width="1.1"') + put(person('f1', { veil: true }), 690, 228, 2.1, { flip: true }) + put(person('f1', { load: true }), 590, 218, 1.7),
        },
        {
          s:
            k.far(near, 3, 1, 244, 292) +
            // Rut, bent over, a few ears in her hand and the cloth full.
            put(
              path('M-9 0C-10 -6 -9.6 -12 -7 -16.4C-4 -20.6 .8 -22 5 -21L10.4 -18.4C12 -17 11.8 -15 10 -14.4L4.6 -13C2.6 -10 2.4 -5 3.4 0z', 'f1') +
                path('M-7 -15C-3 -19.6 1 -21 5 -20.6L9 -18.8C5 -18.4 .6 -17.4 -2 -13.4C-4 -10 -4.4 -5 -4.2 0H-7.4C-8.4 -6 -8.6 -11 -7 -15z', 'f4', 'opacity=".75"') +
                path('M8.6 -21.6C10.4 -23.6 13.6 -23.4 15 -21.2C16.2 -19.2 15.4 -17 13.6 -16.2C11.8 -15.6 9.8 -16.6 9 -18.4z', 'f1') + path('M7 -21C8.4 -24.4 12.4 -25.6 15 -22.6C12.6 -22.2 11 -20.6 10.4 -17.6C9 -16.6 7.6 -16 6 -15.4C5.8 -17.4 6.2 -19.4 7 -21z', 'f5') +
                path('M8 -16.4L12.2 -7.4 13.8 -4.2 12.6 -3.6 5.4 -12.6z', 'f1') + path('M12.6 -5L17 -13M12.8 -5L18.6 -11.4M12.6 -5L15 -14.4', 'lg', 'fill="none" stroke-width=".7"') + path('M17 -13l1 -2.6 -1.8 1zM18.6 -11.4l2 -1.8 -2.4 .2zM15 -14.4l.4 -2.6 -1.4 1.6z', 'fg') +
                path('M-3 -12C-6 -11 -8.6 -7 -7.4 -3.6C-4.6 -1.6 0 -2.6 1.4 -5.4C1.6 -8.4 -.4 -11.4 -3 -12z', 'f5') + path('M-5 -10.6L-7.4 -15M-3.4 -11.6L-3.6 -16.4M-2 -11.6L.4 -15.4', 'lg', 'fill="none" stroke-width=".7"'),
              586, 262, 1.9,
            ),
        },
        { s: path(corn(front2.filter((_, i) => i % 2), 300, 200), 'f2'), move: 'sway', at: [600, 300], time: 9 },
        { s: path(corn(front2.filter((_, i) => i % 2 === 0).map(([x, h, b]) => [x + 3, h - 14, b]), 302, 400), 'f0') + k.far(front, 0, 0, 280, 300) + path(grass(133, front, 200, 20), 'f0'), move: 'sway', at: [600, 300], time: 7, wait: 3 },
      ];
    },
  },
  {
    text: 'David mit der Harfe',
    ref: '1. Samuel 16',
    tile: [498, 58, 214],
    draw(k) {
      const far = ridge(141, 196, 24, { length: 120 });
      const mid = ridge(142, 216, 12, { length: 160 });
      const hill = ridge(143, (x) => 262 - 38 * Math.exp(-(((x - 596) / 118) ** 2)), 4, { length: 130 });
      const front = ridge(144, (x) => 282 + 8 * Math.cos((x - 600) / 90), 4, { length: 90 });
      const flock: [number, number, boolean, boolean][] = [[466, 1.7, true, false], [492, 1.5, true, true], [440, 1.6, false, false], [706, 1.8, true, true], [738, 1.7, false, true], [772, 1.6, true, false], [676, 1.35, true, false], [390, 1.6, true, false], [350, 1.5, true, true], [812, 1.7, true, true], [286, 1.6, false, false], [230, 1.5, true, true], [140, 1.6, true, false]];
      return [
        { s: k.sky(0, 1, 2, 4) + stars(145, 260, 190)[0] + k.glow(612, 118, 230, 0.6) },
        { s: stars(145, 260, 190)[1], move: 'twinkle', time: 6 },
        { s: stars(145, 260, 190)[2], move: 'twinkle', time: 7.5, wait: 3 },
        {
          s:
            circle(612, 118, 74, 'fg') + circle(612, 118, 74, '', k.round(590, 96, 110, [['g', 0], [6, 0.2, 0.6], [5, 0.75]])) +
            [[584, 92, 12], [628, 80, 7], [640, 128, 15], [600, 142, 8], [572, 126, 6], [652, 96, 5], [612, 108, 5]].map(([x, y, r]) => circle(x, y, r, 'f6', 'opacity=".55"')).join('') +
            k.puff(146, 716, 128, 130, [3, 5], 0.75) + k.puff(147, 500, 160, 110, [3, 5], 0.6) +
            k.far(far, 2, 3, 176, 232, false) + k.far(mid, 1, 2, 206, 250) + houses(148, mid, 760, 836, 2, 9, ['f3', 'f2', 'f0'], 0.7) + cypress(752, on(mid, 752) + 2, 22, 'f1') + cypress(845, on(mid, 845) + 2, 19, 'f1') + k.mist(200, 244, 4, 0.25),
        },
        {
          s:
            k.far(hill, 1, 0, 222, 290) + path(soft(hill.filter((p) => p[0] > 380 && p[0] < 800).map(([x, y]) => [x, y + 1] as P)), 'l4', 'fill="none" stroke-width="1.6" opacity=".6"') +
            tree(149, 690, on(hill, 690) + 3, 74, 'f0', { lit: 'f2', lean: -0.08 }) +
            flock.map(([x, s, graze, flip]) => put(sheep('f6', 'f0', graze), x, on(hill, x) - 1.5, s, { flip })).join('') +
            // The rock and the boy on it, playing.
            path('M556 236L562 219 576 212 598 211 612 217 622 228 628 240z', 'f0') + path('M562 219L576 212 598 211 594 216 574 218z', 'f3') +
            put(
              path('M-6.4 0C-8 -3.6 -7.6 -8 -5.4 -11.6C-4.4 -13.4 -2.6 -14.2 -.8 -13.6C1 -13 2 -11.4 2.2 -9.6L2.8 -5.4C6 -5.6 9 -5 11 -3.4L12.8 6.4 14.6 8.6 14.4 9.6H10.8L9 .8C5 .6 1 1 -2 1z', 'f0') +
                path('M-5 -11.4C-3.6 -13.4 -1.8 -14 -.4 -13.4C-2.8 -11.8 -4.4 -7.6 -4.2 -1.6L-6 -.8C-7.2 -4.4 -6.8 -8.4 -5 -11.4zM3 -5.2C6 -5.4 8.8 -4.8 10.6 -3.4L11.4 .6C8.6 -2 6 -3.2 2.6 -3.2z', 'f3') +
                path('M-2.4 -14.6C-3.2 -17 -2 -19.4 .4 -19.6C2.6 -19.8 4 -18.2 3.9 -16.6L4.4 -15.4 3.7 -15.1C3.7 -13.8 2.8 -13.2 1.6 -13.4L.8 -12.6z', 'f0') + path('M-2.6 -14.2C-4 -17 -2.6 -20.4 .4 -20.4C2.4 -20.4 3.8 -19.2 4 -17.8C2.4 -18.4 1 -18 .4 -16.6C.2 -15.4 -1 -14.2 -2.6 -14.2z', 'f0') +
                put(lyre('f5', 'lg'), 7.4, -5.2, 1.05, { turn: 12 }) + path('M-1.6 -11.8C.8 -11.2 3.6 -10.4 6.6 -10.6L7 -9.4C3.6 -8.4 0 -8.6 -2.6 -9.4z', 'f0'),
              584, 213, 1.95,
            ) +
            // His staff leans on the rock.
            path('M548 244L560 196Q562 189 567 192Q571 196 566 199', 'l0', 'fill="none" stroke-width="1.8" stroke-linecap="round"'),
        },
        { s: k.far(front, 0, 0, 274, 300) + path(grass(150, front, 300, 18), 'f0') + path(grass(151, hill, 160, 8), 'f0') + path(stones(152, front, 10, 8), 'f0') },
      ];
    },
  },
  {
    text: 'Die Stadt Davids',
    ref: '1. Chronik 15',
    tile: [492, 66, 212],
    draw(k) {
      const far = ridge(161, 170, 28, { length: 120 });
      const mid = ridge(162, 206, 12, { length: 150 });
      const hill: P[] = Array.from({ length: 101 }, (_, i) => [i * 9, 268 - 108 * Math.exp(-(((i * 9 - 612) / 146) ** 2)) - 12 * Math.exp(-(((i * 9 - 330) / 90) ** 2)) + Math.sin(i / 2.2) * 1.4]);
      const front = ridge(163, (x) => 286 + 5 * Math.sin(x / 70), 4, { length: 110 });
      // The wall runs round the foot of the hill and comes forward in the middle; each piece stands level.
      const foot = (x: number) => 256 - 22 * ((x - 612) / 146) ** 2;
      let wall = '';
      for (let x = 469; x < 754; x += 22) {
        const y = foot(x + 11);
        wall += box(x, y - 26, 22.4, 30, '', k.down(y - 26, y + 4, [[4], [2]])) + path(teeth(x, y - 26, 22, 3.6), 'f4') + path(courses(x, x, y - 24, 22, 26, 6, 0.4), 'l1', 'fill="none" stroke-width=".6" opacity=".5"');
      }
      // Houses all the way down from the top to the wall.
      const slopes = [0, 0.34, 0.68, 1].map((t, i) =>
        houses(169 + i * 7, hill.map(([x, y]) => [x, y + 8 + (foot(x) - 24 - y) * t] as P), 484 + i * 3, 738 - i * 3, i ? 2 : 3, 14 + i, i % 2 ? ['f5', 'f4', 'f1'] : ['f4', 'f3', 'f1'], 0.5),
      );
      const towers = [468, 530, 582, 642, 694, 756].map((x) => {
        const y = foot(x) + 5;
        return box(x - 9, y - 44, 18, 46, 'f4') + box(x + 2, y - 44, 7, 46, 'f3') + path(teeth(x - 11, y - 44, 22, 3.6), 'f4') + path(courses(x + 7, x - 9, y - 42, 18, 42, 6.4, 0.5), 'l1', 'fill="none" stroke-width=".6" opacity=".45"') + path(`M${x - 4} ${y - 26}v-5a2 2.4 0 0 1 4 0v5z`, 'fg');
      }).join('');
      // The road winds up to the gate.
      const way: P[] = [[300, 302], [420, 288], [560, 285], [660, 281], [704, 273], [672, 266], [630, 263], [612, 256]];
      const lights = dice(164);
      const walk: [number, number, number][] = [[612, 281, 1.35], [598, 282, 1.3], [660, 279, 1.25], [676, 277, 1.2], [692, 273, 1.1], [574, 283, 1.4], [556, 284, 1.45], [538, 284, 1.45], [518, 285, 1.5], [498, 285, 1.5], [474, 286, 1.5], [450, 287, 1.55], [680, 266, 0.95], [664, 264, 0.9], [648, 263, 0.85], [632, 261, 0.8]];
      return [
        { s: k.sky(0, 1, 3, 5) + stars(165, 170, 130).join('') + k.glow(612, 130, 230, 0.55) + k.glow(790, 60, 66, 0.4) + moon(790, 60, 19) },
        { s: k.puff(166, 402, 92, 150, [2, 4], 0.6) + k.puff(167, 846, 118, 130, [2, 4], 0.6) + k.puff(168, 180, 70, 120, [1, 3], 0.6), move: 'drift', time: 28 },
        {
          s:
            k.far(far, 2, 4, 146, 218, false) + k.far(mid, 2, 2, 196, 250) + k.mist(186, 240, 5, 0.3) + k.far(hill, 2, 1, 160, 290, false) +
            slopes[0] +
            // The king's house of cedar on top.
            box(578, 122, 66, 40, 'f5') + box(622, 122, 22, 40, 'f4') + path(teeth(575, 122, 72, 4.4), 'f5') + box(596, 104, 32, 20, 'f5') + box(616, 104, 12, 20, 'f4') + path(teeth(594, 104, 36, 3.8), 'f5') +
            [586, 598, 610].map((x) => path(`M${x} 148v-11a3.4 3.8 0 0 1 6.8 0v11z`, 'fg')).join('') + path('M608 114v-5a2.4 2.6 0 0 1 4.8 0v5z', 'fg') + box(576, 128, 70, 1.6, 'f3') +
            slopes.slice(1).join('') + wall + towers + path('M601 261v-20a11 11.5 0 0 1 22 0v20z', 'f0') + path('M604 261v-19a8 8.5 0 0 1 16 0v19z', '', k.down(230, 261, [['g'], [5]])) +
            cypress(456, on(hill, 456) + 3, 40, 'f1') + cypress(446, on(hill, 446) + 3, 30, 'f0') + cypress(766, on(hill, 766) + 3, 42, 'f0') + cypress(778, on(hill, 778) + 3, 32, 'f1') +
            [[420, 24], [398, 27], [372, 24], [340, 28], [306, 25], [798, 28], [826, 30], [856, 27], [270, 26]].map(([x, h], i) => tree(i + 170, x, on(hill, x) + 5, h, 'f1', { lit: 'f3' })).join('') +
            path(soft(way), 'l5', 'fill="none" stroke-width="7" stroke-linecap="round" opacity=".22"') + path(soft(way.slice(0, 5)), 'l5', 'fill="none" stroke-width="11" stroke-linecap="round" opacity=".16"'),
        },
        {
          s:
            walk.map(([x, y, s], i) => (i % 3 === 0 ? k.glow(x + 4 * s, y - 13 * s, 11 * s, 0.75) : '')).join('') + walk.map(([x, y, s], i) => put(person('f0', { veil: i % 4 === 1, arms: i % 3 === 0 ? 'up' : '' }), x, y + lights.in(-1, 1), s * 1.15)).join('') +
            walk.map(([x, y, s], i) => (i % 3 === 0 ? put(flame('fg'), x + 3.8 * s, y - 11.4 * s, 0.42 * s) : '')).join('') + k.glow(636, 264, 26, 0.6) + put(ark('f0', 'fg'), 636, 282, 1.42),
        },
        { s: k.far(front, 0, 0, 280, 300) + path(grass(178, front, 130, 12), 'f0') + path(stones(179, front, 18, 8), 'f0') + tree(180, 128, 292, 62, 'f0', { lean: 0.05 }) + tree(181, 60, 294, 46, 'f0') },
      ];
    },
  },
  {
    text: 'Der Tempel Salomos',
    ref: '1. Könige 7',
    tile: [497, 50, 206],
    draw(k) {
      const far = ridge(181, 196, 20, { length: 120 });
      const mid = ridge(182, 216, 10, { length: 150 });
      const pillar = (x: number) =>
        box(x - 7.5, 240, 15, 6, 'f4') + box(x - 6, 146, 12, 95, '', k.down(x - 6, x + 6, [[5], ['g', 1, 0.3], [5, 1, 0.55], [3]], true)) +
        path(`M${x - 6} 146C${x - 11} 142 ${x - 12} 136 ${x - 9} 130C${x - 12} 127 ${x - 10} 122 ${x - 7} 120H${x + 7}C${x + 10} 122 ${x + 12} 127 ${x + 9} 130C${x + 12} 136 ${x + 11} 142 ${x + 6} 146z`, 'f5') +
        // Lily work on top, a net with pomegranates below.
        [-7, -3.5, 0, 3.5, 7].map((o) => path(`M${x + o * 0.7} 131C${x + o - 3} 127 ${x + o * 1.3 - 1.5} 122 ${x + o * 1.4} 119C${x + o * 1.3 + 1.5} 122 ${x + o + 3} 127 ${x + o * 0.7} 131z`, 'fg', 'opacity=".85"')).join('') +
        path(`M${x - 9.5} 132.4Q${x} 135 ${x + 9.5} 132.4M${x - 8} 144Q${x} 146.4 ${x + 8} 144`, 'l2', 'fill="none" stroke-width="1" opacity=".8"') +
        Array.from({ length: 9 }, (_, i) => circle(x - 8.8 + i * 2.2, 137 + Math.abs(i - 4) * -0.25 + (i % 2) * 3.4, 0.95, 'f2')).join('');
      const tree2 = (x: number) => palm(3, x, 206, 46, 'f3', 0) + box(x - 9, 206, 18, 1.4, 'f3');
      const ox = (x: number, flip: boolean) => put(path('M-6 0L-5.8 -4C-6.6 -6.4 -5 -7.6 -3 -7.6H3C4.4 -8.6 6.4 -8.8 7.4 -7.8L9.4 -5.8C9.6 -5 9 -4.6 8.2 -4.8L6.4 -5C5.8 -3.8 5 -3.2 4.4 -3L4.6 0H3.2L2.8 -2.8H-3.4L-4 0z', 'f1') + path('M6.4 -8.4q.6 -2 2.6 -1.8', 'l1', 'fill="none" stroke-width=".8"'), x, 256, 1.05, { flip });
      const steps = [0, 1, 2, 3, 4].map((i) => box(520 - i * 7, 240 + i * 5, 160 + i * 14, 5.4, i % 2 ? 'f4' : 'f5') + box(520 - i * 7, 240 + i * 5, 160 + i * 14, 1.2, 'fg', 'opacity=".6"')).join('');
      const pave = Array.from({ length: 23 }, (_, i) => `M${600 + (i - 11) * 40} 246L${600 + (i - 11) * 84} 302`).join('') + 'M0 249H900M0 253H900M0 259H900M0 267H900M0 277H900M0 289H900';
      return [
        { s: k.sky(1, 2, 4, 6) + stars(183, 90, 90).join('') + k.glow(600, 150, 290, 0.8) },
        { s: k.beams(600, 176, 330, 17, -92, 92, 0.32), move: 'shine', time: 7 },
        { s: k.puff(184, 300, 84, 170, [3, 5], 0.55) + k.puff(185, 800, 92, 160, [3, 6], 0.55) + k.puff(186, 100, 120, 130, [3, 5], 0.5), move: 'drift', time: 29 },
        {
          s:
            k.far(far, 3, 4, 178, 236) + k.far(mid, 2, 3, 206, 250) + [330, 344, 356, 300, 846, 860, 874, 240, 226].map((x, i) => cypress(x, on(mid, x) + 4, 26 + (i % 3) * 7, 'f2')).join('') + k.mist(200, 246, 5, 0.35) +
            // The court, paved.
            path('M0 246H900V302H0z', '', k.down(246, 300, [[4], [2, 1, 0.35], [1, 1, 0.7], [0]])) + path(pave, 'l1', 'fill="none" stroke-width=".9" opacity=".4"') +
            // Side chambers, then the house, then the porch in front of it.
            box(484, 176, 232, 66, 'f3') + box(484, 176, 232, 2.4, 'f5') + path(courses(1, 484, 180, 232, 62, 9, 0.4), 'l2', 'fill="none" stroke-width=".7" opacity=".5"') + [496, 514, 672, 690].map((x) => path(`M${x} 214v-12a4 4.4 0 0 1 8 0v12z`, 'f1')).join('') +
            box(516, 134, 168, 108, 'f4') + box(516, 134, 168, 3, 'f6') + path(teeth(516, 134, 168, 4), 'f4') + path(courses(2, 516, 140, 168, 100, 9, 0.4), 'l3', 'fill="none" stroke-width=".7" opacity=".6"') +
            box(544, 96, 112, 146, '', k.down(96, 242, [[6], [5], [4]])) + box(540, 92, 120, 6, 'fg') + box(542, 98, 116, 3, 'f4') + path(teeth(542, 92, 116, 4.4), 'f6') + box(544, 112, 112, 1.6, 'f4', 'opacity=".7"') +
            Array.from({ length: 11 }, (_, i) => path(`M${549 + i * 10.2} 108l3 -6 3 6z`, 'f4', 'opacity=".7"')).join('') +
            path(courses(3, 544, 114, 112, 126, 9, 0.45), 'l4', 'fill="none" stroke-width=".7" opacity=".55"') +
            // The open doors, and the light of the lampstands inside.
            path('M572 242V150h56v92z', 'f2') + path('M578 242V156h44v86z', '', k.down(156, 242, [['g'], ['g', 1, 0.6], [6]])) + path('M578 156L566 162V246L578 242zM622 156L634 162V246L622 242z', 'f3') + path('M572 166l0 70M628 166l0 70', 'l5', 'fill="none" stroke-width="3" stroke-dasharray="7 5" opacity=".7"') +
            path('M600 242V196M590 242V204M610 242V204M584 212q0 14 16 14t16 -14M590 206q0 12 10 12t10 -12', 'l4', 'fill="none" stroke-width="1.6" opacity=".85"') + [584, 590, 600, 610, 616].map((x, i) => put(flame('f5'), x, [212, 205, 196, 205, 212][i], 0.55)).join('') +
            tree2(530) + tree2(670) + pillar(556) + pillar(644) + steps,
        },
        { s: k.glow(600, 200, 52, 0.7) + smoke(187, 600, 160, 40, 16, 12, ['f6', 'fg', 'fg'], [0, -0.2]), move: 'shine', time: 5 },
        {
          s:
            // The sea of bronze on its twelve oxen, and the altar.
            ox(716, true) + ox(730, false) + ox(748, false) + ox(700, true) + path('M694 232C696 246 708 250 722 250S748 246 750 232z', '', k.down(694, 750, [[5], ['g', 1, 0.35], [4, 1, 0.6], [2]], true)) + oval(722, 232, 28, 4.6, 'f3') + oval(722, 232.4, 24.6, 3.2, 'fg') + path('M696 238Q722 246 748 238', 'l3', 'fill="none" stroke-width="1" stroke-dasharray="1.6 1.6"') +
            path('M462 262l4 -24h40l4 24z', 'f2') + path('M498 238h8l4 24h-9z', 'f1') + path('M464 238l-1 -5 5 5zM508 238l1 -5 -5 5z', 'f2') + path('M464 246h44', 'l4', 'fill="none" stroke-width="1" opacity=".7"') + path('M510 262l18 6v-1.6l-17 -8z', 'f2') +
            [[560, 270, 1.5], [574, 272, 1.55], [628, 271, 1.5], [656, 274, 1.6], [536, 276, 1.7], [672, 277, 1.7], [592, 268, 1.4], [780, 272, 1.6], [794, 274, 1.6], [430, 273, 1.6], [416, 275, 1.65]].map(([x, y, s], i) => put(person('f0', { veil: i % 3 === 1, arms: i % 5 === 0 ? 'up' : '' }), x, y, s)).join(''),
        },
        { s: k.glow(486, 230, 34, 0.7) + put(flame('fg'), 480, 238, 1.15) + put(flame('fg'), 492, 238, 1.4) + put(flame('fg'), 486, 239, 1.8), move: 'flicker', at: [486, 238], time: 2.4 },
        { s: box(-2, 274, 904, 30, '', k.down(274, 300, [[0, 0], [0]])) },
      ];
    },
  },
  {
    text: 'Alle Flüsse laufen ins Meer',
    ref: 'Prediger 1',
    tile: [516, 44, 212],
    draw(k) {
      const back = ridge(201, (x) => 178 - 26 * Math.exp(-(((x - 180) / 150) ** 2)) + Math.max(0, x - 330) * 0.16, 22, { length: 90 });
      const shore: P[] = [[-4, 214], [90, 206], [190, 212], [290, 206], [380, 214], [450, 212], [508, 218], [540, 223], [500, 229], [470, 233]];
      const land2 = soft(shore) + 'Q396 238 398 247Q398 256 430 262L404 270 420 286 380 302 -4 302z';
      const course: [number, number, number][] = [[196, 210, 1.5], [230, 217, 2.4], [196, 226, 4], [262, 236, 6], [236, 250, 10], [330, 254, 12], [362, 243, 11], [420, 243, 14], [462, 247, 19]];
      const river = soft(course.map(([x, y, w]) => [x, y - w * 0.36] as P)) + soft(course.slice().reverse().map(([x, y, w]) => [x + w * 0.4, y + w * 0.62] as P)).replace('M', 'L') + 'z';
      // The wind goes round and round.
      const wind = (x: number, y: number, s: number) => `M${x - 150 * s} ${y + 6 * s}C${x - 90 * s} ${y - 10 * s} ${x - 40 * s} ${y + 14 * s} ${x + 10 * s} ${y + 2 * s}S${x + 62 * s} ${y - 34 * s} ${x + 36 * s} ${y - 42 * s}S${x + 2 * s} ${y - 20 * s} ${x + 24 * s} ${y - 16 * s}`;
      const d = dice(203);
      let leaves = '';
      for (let i = 0; i < 9; i++) leaves += put(path('M-3 0Q0 -2.4 3.6 0Q0 2.2 -3 0z', i % 3 ? 'f5' : 'fg'), d.in(430, 830), d.in(70, 170), d.in(0.8, 1.5), { turn: d.in(-50, 50) });
      const waves = (y: number, a: number, l: number, c: string, o: number) => {
        const pts: P[] = [];
        for (let x = 300; x <= 930; x += 9) pts.push([x, y + Math.sin(x / l) * a + Math.sin(x / (l * 0.43)) * a * 0.4]);
        return path(soft(pts) + 'V302H300z', c, `opacity="${o}"`);
      };
      return [
        { s: k.sky(2, 3, 4, 6) + k.glow(622, 150, 280, 0.9) + [118, 92, 68].map((r, i) => circle(622, 152, r, 'fg', `opacity="${[0.1, 0.14, 0.22][i]}"`)).join('') + circle(622, 152, 46, 'fg') },
        { s: k.beams(622, 152, 360, 21, -100, 100, 0.2), move: 'shine', time: 8 },
        { s: k.puff(204, 830, 104, 140, [4, 'g'], 0.75) + k.puff(205, 470, 84, 120, [4, 6], 0.6) + k.puff(206, 260, 60, 150, [3, 5], 0.55), move: 'drift', time: 24 },
        { s: path(wind(600, 96, 1) + wind(760, 66, 0.7) + wind(440, 134, 0.6), 'lg', 'fill="none" stroke-width="1.7" stroke-linecap="round" opacity=".7"') + leaves, move: 'gust', time: 12 },
        {
          s:
            k.far(back, 3, 4, 140, 214, false) + k.peak(209, 214, 112, 120, 110, 212, [3, 2, 4]) + k.peak(210, 96, 128, 110, 120, 212, [3, 2, 4], 0.2) + path('M214 112L202 128 208 126 212 133 217 126 224 130z', 'fg', 'opacity=".9"') + path('M96 128L86 141 92 139 97 146 102 139 108 142z', 'fg', 'opacity=".9"') + k.mist(170, 216, 6, 0.3) +
            path(`M0 196H900V302H0z`, '', k.down(196, 300, [[6], [4, 1, 0.3], [2, 1, 0.75], [0]])) + path('M590 197L560 300H700L654 197z', '', k.down(196, 290, [['g', 0.9], ['g', 0.25], ['g', 0]])) +
            path(glitter(207, 200, 286, 90, { x: 622, spread: 110 }), 'fg', 'opacity=".85"') + path(glitter(208, 200, 290, 70, undefined, 420, 900), 'f6', 'opacity=".5"'),
        },
        { s: put(path('M-13 0L13 0C11 4 8 5.4 5 5.4H-6C-9 5.4 -12 3.4 -13 0z', 'f0') + path('M0 -1V-24', 'l0', 'stroke-width="1.1"') + path('M1 -23C9 -18 11 -10 10 -3H1z', 'f1') + path('M-1 -20C-7 -14 -9 -8 -9 -3H-1z', 'f2'), 744, 208, 0.95), move: 'bob', at: [744, 210], time: 7 },
        { s: waves(236, 3, 40, 'f3', 0.55) + waves(252, 4, 52, 'f2', 0.7), move: 'shimmer', time: 9 },
        {
          s:
            path(land2, '', k.down(206, 292, [[2], [1], [0]])) + path(river, '', k.down(200, 456, [['g'], [6, 1, 0.4], [5, 1, 0.74], [4, 0]], true)) + path(glitter(211, 238, 256, 20, undefined, 250, 430), 'fg', 'opacity=".9"') +
            [[60, 30], [38, 24], [120, 26], [150, 22], [300, 24], [322, 28], [404, 26], [424, 22], [456, 20]].map(([x, h], i) => tree(i + 212, x, on(shore, x) + 5, h, 'f1', { lit: 'f3' })).join('') + houses(220, [[340, 211], [400, 216]], 346, 392, 1, 11, ['f4', 'f3', 'f1'], 0.5) + path(grass(221, shore, 60, 7, 0, 520), 'f1') +
            [[130, 274], [170, 280], [300, 284], [86, 268], [344, 290]].map(([x, y], i) => bush(i + 3, x, y, 38, 'f0')).join(''),
        },
        { s: path(bird(690, 118, 10) + bird(712, 108, 8) + bird(732, 120, 7) + bird(560, 104, 7), 'f1'), move: 'glide', time: 15 },
        { s: waves(276, 4, 60, 'f0', 0.75) + box(-2, 268, 904, 36, '', k.down(268, 298, [[0, 0], [0]])) },
      ];
    },
  },
];

export default scenes;
