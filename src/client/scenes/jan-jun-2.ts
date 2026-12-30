// January to June of the second year. What each picture shows is read in its month.
import { bird, box, bush, circle, crowd, cypress, dice, dot, elder, flame, glitter, grass, group, houses, leaf, on, oval, palm, path, person, put, ridge, sheep, smoke, soft, stars, stones, tree, veil, type P, type Scene } from './kit.ts';

/** A horse at full gallop to the right, around 0, 0 at its belly. */
const horse = (c: string, mane: string) =>
  path('M-10.6 -7.8C-14 -10 -17.6 -9.4 -21 -6C-17.6 -6.8 -14.4 -6 -11 -4z', mane) +
  path('M-11 -3C-12 -6.4 -10.4 -9.2 -6.6 -9.6C-2.6 -9.8 .6 -8.6 3.8 -9.6C5.8 -11 7 -13.4 8.8 -15.4L9.2 -17.4 10.6 -16C12.4 -15.6 13.8 -13.8 15.4 -11.8C15.8 -10.8 15.2 -9.8 14.2 -10.1L11.8 -11.2C10.8 -9.4 10.2 -7.4 9 -5.6L13.6 -5.2 17.8 -2.4 17 -1.2 12.6 -3 7.6 -3.2 11.6 -.4 13.8 3.4 12.6 4 9.8 1 4.4 -2.2C1 -1.4 -2.6 -1.6 -5.6 -2.2L-8.4 1.2 -13.8 2.4 -16.8 5.4 -17.9 4.5 -15.2 1 -11 -1.2z', c) +
  path('M-9 -3L-11.6 3 -15.8 6.2 -14.9 7.3 -10.2 4.6 -6.6 -1z', c) + path('M9 -15.8C5.4 -15.2 2.8 -12.8 .6 -9.4L3.8 -9.6C5.8 -11 7.2 -13.4 9 -15.8z', mane);

const scenes: Scene[] = [
  {
    text: 'Elia fährt im Feuerwagen auf',
    ref: '2. Könige 2',
    tile: [534, 6, 214],
    draw(k) {
      const back = ridge(301, 206, 30, { length: 100 });
      const mid = ridge(302, 224, 12, { length: 150 });
      const bank = ridge(303, (x) => 262 - 10 * Math.exp(-(((x - 510) / 120) ** 2)), 5, { length: 140 });
      const front = ridge(304, 286, 5, { length: 110 });
      // The storm carries the chariot: ribbons of fire that wind up from the ground.
      const d = dice(305);
      const ribbon = (o: number, w: number): string => {
        const a: P[] = [];
        const b: P[] = [];
        for (let i = 0; i <= 30; i++) {
          const t = i / 30;
          const x = 432 + t * 158 + Math.sin(t * 7 + o) * 44 * (1 - t) + o * 5 * (1 - t);
          const y = 252 - t ** 0.9 * 134 + Math.cos(t * 7 + o) * 13 * (1 - t);
          const h = w * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.7 * (0.55 + 0.45 * Math.sin(t * 11 + o * 2) ** 2);
          a.push([x - h * 0.5, y - h]);
          b.push([x + h * 0.5, y + h]);
        }
        return soft(a) + soft(b.reverse()).replace('M', 'L') + 'z';
      };
      let sparks = '';
      for (let i = 0; i < 70; i++) {
        const t = d.next();
        sparks += dot(430 + t * 190 + d.in(-46, 46), 250 - t * 150 + d.in(-34, 34), d.in(0.6, 2.1));
      }
      const wheel = (x: number, y: number, r: number) =>
        circle(x, y, r, 'lg', 'fill="none" stroke-width="2.6"') + circle(x, y, 2.6, 'fg') + path(Array.from({ length: 8 }, (_, i) => `M${x} ${y}L${(x + Math.cos((i * Math.PI) / 4) * r).toFixed(1)} ${(y + Math.sin((i * Math.PI) / 4) * r).toFixed(1)}`).join(''), 'lg', 'fill="none" stroke-width="1.3"');
      const wagon =
        path('M-20 -4C-22 -14 -18 -22 -10 -24L8 -25C13 -25 15 -21 14.6 -16L13.6 -2C6 1 -12 1 -20 -4z', 'f4') + path('M-20 -4C-22 -14 -18 -22 -10 -24L-6 -24.2C-13 -20 -15 -12 -13 -1.4C-16 -2 -18.4 -2.8 -20 -4z', 'f6') + path('M-18 -20.6C-8 -24.6 4 -25.6 14.6 -22.6', 'lg', 'fill="none" stroke-width="2"') + path('M-19.8 -7C-8 -3.4 4 -3 14 -5.4', 'lg', 'fill="none" stroke-width="1"') + path('M14 -8L44 -13.6l.2 1.4L14 -6z', 'f5') +
        put(elder('f1', 'f5', { arm: 'up' }), -3, -14, 3.1) + path('M-6 -39C-16 -44 -24 -42 -34 -48C-30 -38 -22 -32 -12 -28z', 'f3') + wheel(-3, 3, 11);
      return [
        { s: k.sky(0, 1, 2, 4) + stars(306, 200, 170).join('') + k.glow(626, 96, 250, 0.75) },
        { s: k.beams(650, 88, 300, 19, -180, 180, 0.24), move: 'shine', time: 6 },
        { s: smoke(307, 640, 14, 230, 40, 26, ['f2', 'f3', 'f5'], [0, 0.24]) + smoke(308, 820, 30, 170, 36, 20, ['f1', 'f2', 'f3'], [-0.18, 0.14]) + smoke(309, 430, 26, 180, 36, 20, ['f1', 'f2', 'f3'], [0.18, 0.14]), move: 'drift', time: 25 },
        {
          s:
            k.far(back, 2, 3, 180, 244, false) + k.far(mid, 2, 1, 212, 262) +
            path('M0 244C160 238 300 250 420 246S700 238 900 246V268H0z', '', k.down(240, 268, [[5], [3]])) + path(glitter(310, 246, 264, 60, { x: 560, spread: 240 }), 'fg', 'opacity=".75"') + path(glitter(311, 246, 264, 40), 'f6', 'opacity=".5"'),
        },
        { s: path(ribbon(0, 17), 'f3', 'opacity=".75"') + path(ribbon(2.1, 14), 'f4', 'opacity=".85"') + path(ribbon(4.2, 10), 'f5', 'opacity=".9"') + path(ribbon(1.2, 5), 'fg', 'opacity=".9"') + path(ribbon(3.4, 3.6), 'fg', 'opacity=".9"'), move: 'shimmer', time: 5 },
        { s: path(sparks, 'fg', 'opacity=".9"'), move: 'rise', time: 9 },
        {
          s:
            k.glow(640, 92, 96, 0.7) + put(horse('f5', 'fg'), 706, 84, 1.85, { turn: -16 }) + put(horse('f6', 'fg'), 690, 97, 1.95, { turn: -14 }) + path('M634 98L672 82M634 101L668 95', 'lg', 'fill="none" stroke-width="1.1"') +
            put(wagon, 610, 116, 1.06, { turn: -13 }) + put(flame('f5', 'fg'), 588, 128, 2.2, { turn: -104 }) + put(flame('f5', 'fg'), 597, 137, 1.7, { turn: -112 }) + put(flame('f5', 'fg'), 582, 112, 1.6, { turn: -92 }),
          move: 'float', time: 8,
        },
        {
          s:
            k.far(bank, 1, 0, 250, 298) + put(elder('f0', 'f4', { arm: 'up' }), 512, 256, 3.6) + palm(4, 452, 262, 66, 'f0', -0.12) + palm(5, 438, 264, 48, 'f1', 0.12) + palm(6, 782, 264, 70, 'f0', 0.1) + palm(7, 812, 266, 52, 'f1', -0.1) + bush(8, 446, 266, 40, 'f0') + bush(9, 798, 268, 46, 'f0') +
            crowd(312, bank, 690, 756, 7, 14, 'f0') + path(grass(313, bank, 90, 12), 'f0') + k.far(front, 0, 0, 280, 300) + path(grass(314, front, 80, 13), 'f0'),
        },
      ];
    },
  },
  {
    text: 'Jona und der große Fisch',
    ref: 'Jona 1',
    tile: [500, 72, 212],
    draw(k) {
      const sea = (y: number, a: number, l: number, shift: number): P[] => {
        const pts: P[] = [];
        // Steep on one side and hollow on the other, as in a storm.
        for (let x = -10; x <= 912; x += 6) {
          const p = (x + shift) / l;
          pts.push([x + Math.cos(p) * a * 0.75, y - Math.sin(p) * a - Math.sin(p * 0.47 + shift) * a * 0.55]);
        }
        return pts;
      };
      const crest = (pts: P[], a: number) => path(soft(pts) + soft(pts.slice().reverse().map(([x, y], i) => [x, y + a * (0.3 + 0.7 * Math.abs(Math.sin(i / 5)))] as P)).replace('M', 'L') + 'z', 'fg', 'opacity=".75"');
      const w1 = sea(132, 12, 23, 40);
      const w2 = sea(146, 13, 29, 176);
      const w3 = sea(162, 11, 36, 300);
      const d = dice(321);
      let rain = '';
      for (let i = 0; i < 190; i++) {
        const [x, y, l] = [d.in(-20, 920), d.in(-10, 130), d.in(8, 20)];
        rain += `M${x.toFixed(1)} ${y.toFixed(1)}l${(-l * 0.42).toFixed(1)} ${l.toFixed(1)}`;
      }
      let bubbles = '';
      for (let i = 0; i < 26; i++) bubbles += circle(d.in(686, 752), d.in(166, 252), d.in(0.8, 3), 'lg', `fill="none" stroke-width=".8" opacity="${d.in(0.4, 0.9).toFixed(2)}"`);
      const ship =
        path('M-42 -10C-38 4 -28 12 -14 13H16C30 12 40 2 46 -14L36 -10H-32z', 'f0') + path('M-42 -10L-32 -10H36L46 -14C45 -10 44 -7 42.6 -4H-39.6C-40.6 -6 -41.4 -8 -42 -10z', 'f3') + path('M-38 0H40M-32 6H35', 'l2', 'fill="none" stroke-width="1"') + path('M46 -14q6 -4 4 -11 -5 1 -7 7zM-42 -10q-7 -2 -7 -9 6 0 9 6z', 'f0') +
        path('M-1.4 -10L0 -66h2.4L4 -10z', 'f0') + path('M-26 -59L30 -62l.2 2.4L-26 -56.6z', 'f0') + path('M-24 -57C-20 -46 -20 -34 -26 -22C-14 -28 -6 -24 0 -20L2 -58.6zM3 -58.8L28 -60C32 -48 31 -38 25 -26L20 -32 16 -22 9 -27 4 -20z', 'f5') + path('M-24 -57C-20 -46 -20 -34 -26 -22L-19 -24.6C-13 -36 -13 -47 -16 -57.4zM22 -59.7L28 -60C32 -48 31 -38 25 -26L20 -32C25 -40 25 -50 22 -59.7z', 'f3') +
        path('M1 -66L-40 -11M1 -66L42 -13M-24 -57L-30 -12M28 -60L34 -12', 'l0', 'fill="none" stroke-width=".9"') + [-24, -14, 14, 26].map((x, i) => put(person('f0', { arms: i % 2 ? 'up' : 'out' }), x, -9, 1.25, { flip: x < 0 })).join('');
      const fish =
        path('M-86 4C-70 -26 -24 -42 18 -36C46 -32 70 -18 84 2C70 14 46 20 22 21C-16 23 -54 18 -86 4z', '', k.down(-40, 24, [[3], [2], [1]])) +
        path('M-84 5C-98 -2 -108 -16 -122 -20C-116 -10 -116 0 -120 14C-108 14 -96 10 -84 5z', 'f2') + path('M-8 -39C-2 -50 12 -54 26 -52C20 -46 18 -40 20 -35.6zM10 20C4 32 -8 38 -22 38C-14 32 -10 26 -10 20.8z', 'f1') +
        // The pale belly with its folds, the great mouth, the eye.
        path('M84 2C68 6 48 7 34 5C10 4 -24 8 -60 12C-32 21 -4 22 22 21C46 20 70 14 84 2z', 'f5') + path('M72 9C44 13 6 12 -40 14M62 13.4C36 17 4 16.4 -26 17.4M48 17.4C28 19.8 6 19.6 -8 19.8', 'l3', 'fill="none" stroke-width="1" opacity=".7"') +
        path('M84 2C68 6 48 7 34 5C40 1 44 -1 48 -2', 'l0', 'fill="none" stroke-width="2" stroke-linecap="round"') + circle(44, -9, 3, 'f0') + circle(45, -10, 1, 'fg') + path('M37 -9q7 -7.4 14 -.4', 'l4', 'fill="none" stroke-width="1.1" stroke-linecap="round"') +
        [[-20, -20, 4], [-34, -14, 3], [-6, -26, 3.4], [6, -20, 2.4], [-48, -8, 3], [-18, -8, 2.4], [16, -28, 2.6]].map(([x, y, r]) => oval(x, y, r * 1.4, r, 'f4', 'opacity=".4"')).join('');
      return [
        { s: k.sky(1, 2, 3, 4) + smoke(322, 420, 8, 330, 52, 34, ['f1', 'f2', 'f3'], [0.1, 0.24]) + smoke(323, 760, 6, 330, 56, 34, ['f1', 'f2', 'f3'], [-0.1, 0.24]) + smoke(324, 110, 10, 320, 50, 32, ['f1', 'f2', 'f3'], [0.1, 0.24]) + k.glow(716, 70, 120, 0.4) },
        { s: path('M722 24L734 24 726 48 737 49 712 88 718 60 708 59z', 'fg') + path('M476 30L484 30 478 48 486 49 468 78 472 57 465 56z', 'fg', 'opacity=".7"') + k.glow(722, 50, 70, 0.7), move: 'flash', time: 9 },
        { s: path(rain, 'l6', 'fill="none" stroke-width=".9" opacity=".4"'), move: 'rain', time: 1.4 },
        { s: k.far(w1, 4, 2, 122, 190) + crest(w1, 5), move: 'shimmer', time: 7 },
        { s: put(ship, 610, 138, 0.94, { turn: -8 }), move: 'bob', at: [610, 142], time: 6 },
        { s: k.far(w2, 3, 1, 134, 210) + crest(w2, 6), move: 'shimmer', time: 8, wait: 3 },
        {
          s:
            path(soft(w3) + 'V302H-10z', '', k.down(150, 300, [[4], [2, 1, 0.3], [1, 1, 0.62], [0]])) + crest(w3, 6) +
            // Light that still reaches the deep.
            path('M540 172L470 300H540L580 172zM620 170L610 300H700L660 170zM710 176L760 290H820L744 176z', '', k.down(170, 284, [['g', 0], ['g', 0.24, 0.22], ['g', 0]])),
        },
        { s: put(fish, 612, 232, 0.92), move: 'float', time: 10 },
        {
          s:
            // Jona sinks, his cloak above him.
            put(path('M-1.4 -11.6C1 -15 5 -14.6 8 -18C10.6 -21 14.6 -20.6 17.6 -25.6C18.6 -20 17 -14.6 13.4 -11.6C9.6 -8.4 5.6 -8 1.8 -4.4z', 'f4') + path('M3 -11.4C7 -13.4 11 -15.4 15.4 -20.6M3.4 -8.6C7.6 -10 11 -11.6 14 -14.6', 'l3', 'fill="none" stroke-width=".7"') + path('M0 0C-3 -3 -3.4 -8 -1.4 -11C-3.8 -12.4 -6 -15.4 -7 -19L-5.4 -19.6C-4 -16.4 -2 -14.4 .4 -13.4C2.4 -14.6 4 -17 4.8 -20L6.4 -19.6C5.8 -15.6 4 -12.4 1.8 -10.8C3.4 -7 3 -3 1.6 0L5 6 3.6 7 -.4 1.6 -3.6 7.4 -5 6.6z', 'fg') + circle(-0.6, -14.4, 2.3, 'fg'), 716, 204, 1.45, { turn: 24 }),
          move: 'bob', at: [716, 190], time: 6,
        },
        { s: bubbles, move: 'rise', time: 9 },
        { s: [[470, 236, 1.2], [488, 246, 1], [452, 250, 0.9], [300, 230, 1.3], [326, 244, 1], [840, 252, 1.2], [816, 262, 0.9]].map(([x, y, s]) => put(path('M-6 0C-3.4 -3 2 -3 5.4 0C2 2.8 -3.4 2.8 -6 0zM-5 0L-9 -2.8C-8.4 -1 -8.4 1 -9 2.8z', 'f3'), x, y, s)).join('') + path('M396 302C392 284 402 276 396 262C406 272 404 284 408 302zM420 302C418 288 428 284 424 270C434 282 430 290 434 302zM786 302C782 280 794 274 788 256C800 270 796 286 800 302zM760 302C758 290 766 286 763 276C771 284 769 292 772 302z', 'f2') + box(-2, 270, 904, 34, '', k.down(270, 300, [[0, 0], [0]])), move: 'drift', time: 20 },
      ];
    },
  },
  {
    text: 'Ein Reis aus dem Stumpf',
    ref: 'Jesaja 11',
    tile: [496, 74, 210],
    draw(k) {
      const back = ridge(341, 180, 24, { length: 120 });
      const mid = ridge(342, 212, 12, { length: 150 });
      const hill = ridge(343, (x) => 258 - 14 * Math.exp(-(((x - 600) / 150) ** 2)), 4, { length: 140 });
      const front = ridge(344, 286, 5, { length: 100 });
      const stump = (x: number, y: number, s: number) => put(path('M-10 0C-7 -2 -6.4 -5 -6 -11L6 -11.6C6.4 -5 7 -2 10 0L4 1H-5z', 'f1') + oval(0, -11.3, 6, 1.9, 'f4') + oval(0, -11.3, 3.4, 1, 'l3', 'fill="none" stroke-width=".5"'), x, y, s);
      // The big stump: bark, roots, rings of many years.
      const big =
        path('M-78 24C-60 18 -48 10 -42 -4C-38 -18 -38 -34 -40 -50C-26 -56 26 -56 40 -50C38 -34 38 -18 43 -4C50 10 62 17 80 23C62 24 52 22 44 18C46 24 52 30 60 34H36C30 28 26 24 22 22C20 28 16 34 10 38H-12C-14 32 -16 26 -18 22C-24 26 -32 32 -42 35H-64C-54 30 -48 24 -46 19C-54 24 -66 26 -78 24z', '', k.down(-60, 60, [[3], [2, 1, 0.45], [1]], true)) +
        path('M-32 -48C-30 -30 -32 -12 -40 6M-22 -47C-22 -28 -22 -8 -28 16M-10 -46C-11 -24 -9 -4 -12 18M4 -46C3 -26 6 -8 6 16M16 -46C17 -26 17 -8 24 12M28 -48C28 -30 28 -12 36 6M-37 -30l4 6M22 -20l5 7M-16 -4l4 8M10 -34l3 6', 'l0', 'fill="none" stroke-width="1.5" stroke-linecap="round" opacity=".65"') +
        oval(0, -50, 40, 9.6, 'f5') + [32, 25, 18.6, 12.4, 6.6].map((r, i) => oval(-1.4 + i * 0.5, -50 + i * 0.1, r, r * 0.235, 'l3', 'fill="none" stroke-width="1" opacity=".75"')).join('') + path('M-1 -50L30 -54M-1 -50L-22 -44M-1 -50L-14 -57', 'l3', 'fill="none" stroke-width="1" opacity=".75"');
      const shoot =
        path('M-1.8 2C-2.6 -14 2.4 -26 -.6 -44C-1.4 -52 .4 -60 3 -67L4.6 -66.4C2.6 -59 1.6 -52 2.6 -44C5 -26 1 -14 2.2 2z', 'f2') +
        path(leaf(-0.6, -18, 21, 206, 0.32) + leaf(0.6, -26, 24, -28, 0.32) + leaf(0, -36, 21, 212, 0.32) + leaf(1.4, -44, 21, -34, 0.32) + leaf(0.4, -53, 17, 218, 0.32) + leaf(2.4, -60, 16, -48, 0.32) + leaf(3.4, -66, 14, -96, 0.32), 'f3') +
        path([[-0.6, -18, 21, 206], [0.6, -26, 24, -28], [0, -36, 21, 212], [1.4, -44, 21, -34], [0.4, -53, 17, 218], [2.4, -60, 16, -48], [3.4, -66, 14, -96]].map(([x, y, l, t]) => `M${x} ${y}L${(x + Math.cos((t * Math.PI) / 180) * l * 0.86).toFixed(1)} ${(y + Math.sin((t * Math.PI) / 180) * l * 0.86).toFixed(1)}`).join(''), 'lg', 'fill="none" stroke-width=".9"');
      const wolf = path('M-15 0C-17 -3 -16 -7.4 -11.6 -8.4C-7 -9.2 -2 -8.4 2 -9C4 -10.4 4.8 -12.6 6.4 -14.2L6.6 -17 8.8 -15 10.4 -16.8 10.8 -14C13 -13 15.4 -11.2 17.4 -9.8C17.6 -8.6 16.6 -8 15.4 -8.2L11.4 -7.8C10 -5.8 9.4 -3.8 9.6 -2L14.6 -1.2 14.6 0zM-14.6 -1.4C-19 0 -23 -1 -25 -4.4C-21.6 -4 -18.4 -5 -15.4 -6.4z', 'f1');
      const lamb = path('M-8 0C-9.6 -1.8 -9.4 -4.6 -7.4 -5.6C-6.4 -7.4 -4 -7.8 -2.4 -7C-.6 -8 1.6 -7.6 2.6 -6.2C4.6 -5.6 5.2 -3.4 4.4 -1.8L4.6 0z', 'fg') + path('M2.6 -6.2C2.4 -8.6 4 -10.4 6 -10L8.8 -8.4C9.2 -7.4 8.6 -6.6 7.6 -6.8L5.6 -6.4 5 -4z', 'f5') + path('M3.4 -9L.8 -9.6 2.6 -7.8z', 'f5') + path('M4 0h4.4v-1.2H4.4z', 'f5');
      const trunks: [number, number][] = [[424, 1.5], [452, 1.2], [482, 1.35], [744, 1.4], [776, 1.6], [804, 1.25], [836, 1.5], [390, 1.3], [330, 1.6], [296, 1.2], [250, 1.5], [196, 1.4], [140, 1.6], [84, 1.3], [872, 1.3]];
      return [
        { s: k.sky(1, 2, 4, 6) + stars(345, 90, 80).join('') + k.glow(600, 168, 290, 0.95) + circle(600, 184, 58, 'fg', 'opacity=".95"') },
        { s: k.beams(600, 184, 370, 23, -96, 96, 0.3), move: 'shine', time: 8 },
        { s: k.puff(346, 370, 76, 130, [3, 5], 0.6) + k.puff(347, 818, 62, 140, [3, 5], 0.6) + k.puff(348, 160, 98, 150, [3, 5], 0.55), move: 'drift', time: 28 },
        { s: k.far(back, 4, 5, 158, 226, false) + k.far(mid, 3, 3, 200, 254) + trunks.map(([x, s], i) => stump(x, on(mid, x) + 6 + (i % 3) * 3, s)).join('') + k.mist(204, 256, 6, 0.35) },
        { s: k.far(hill, 2, 1, 244, 296) + path(grass(349, hill, 150, 9), 'f1') + put(big, 600, 236, 1) + k.glow(601, 156, 58, 0.55) },
        { s: put(shoot, 599, 187, 1), move: 'sway', at: [600, 187], time: 7 },
        { s: put(wolf, 716, 266, 1.75, { flip: true }) + put(lamb, 672, 268, 1.7) + put(sheep('fg', 'f0'), 476, 262, 1.8) + put(sheep('f6', 'f0', false), 446, 258, 1.5, { flip: true }) },
        { s: k.far(front, 0, 0, 280, 300) + path(grass(350, front, 260, 22), 'f0') + path(grass(351, front, 60, 15), 'f1') + bush(3, 420, 290, 50, 'f0') + bush(4, 790, 290, 54, 'f0') },
      ];
    },
  },
  {
    text: 'Schwerter zu Pflugscharen',
    ref: 'Micha 4',
    tile: [488, 72, 214],
    draw(k) {
      const far = ridge(361, 184, 26, { length: 110 });
      const mid = ridge(362, 208, 9, { length: 160 });
      const field = ridge(363, (x) => 236 + 5 * Math.sin(x / 140 + 1), 2, { length: 200 });
      const front = ridge(364, 288, 4, { length: 100 });
      const furrows = Array.from({ length: 34 }, (_, i) => `M${430 + (i - 16) * 15} 238Q${470 + (i - 16) * 34} 258 ${560 + (i - 16) * 92} 302`).join('');
      // People from everywhere on the way up.
      const road: P[] = [[470, 236], [560, 226], [640, 216], [566, 200], [650, 184], [588, 166], [640, 150], [616, 132], [622, 118]];
      const along = (t: number): P => {
        const i = Math.min(road.length - 2, Math.floor(t * (road.length - 1)));
        const f = t * (road.length - 1) - i;
        return [road[i][0] + (road[i + 1][0] - road[i][0]) * f, road[i][1] + (road[i + 1][1] - road[i][1]) * f];
      };
      const people = Array.from({ length: 40 }, (_, i) => {
        const [x, y] = along(i / 41);
        return put(person('f0', { veil: i % 3 === 0, staff: i % 4 === 1 }), x, y + 2, 1.05 - (i / 40) * 0.72);
      }).join('');
      const ox = (c: string, lit: string) =>
        path('M-17 0L-16.4 -9C-18.4 -14 -16 -19 -11 -20C-4 -21 4 -20.4 9 -21.4C12 -23.6 15 -24.8 18.4 -23.4L24 -18.6C25 -16.8 24 -15.2 22 -15.2L18 -15.4C16.8 -12.4 15 -10.6 12.8 -9.6L13.6 0H10.4L9 -8.4C3 -7.2 -5 -7.4 -10 -8.6L-12 -4.4 -11.6 0H-14.4L-14 -4.6zM-17 -17C-20 -14 -20.4 -9 -19.6 -4.4L-18.4 -4.4C-18.6 -9 -18 -12.4 -15.6 -15z', c) +
        path('M18 -23.4C19 -27.4 22 -29.4 26 -29C23.6 -27.4 22 -25.6 21 -22.6zM14.6 -23.8C14 -27.6 11.6 -30 8.4 -30.4C11 -28.4 12 -26.4 12.4 -23.4z', 'f6') + path('M-13 -18.6C-6 -20 4 -19.4 9.4 -20.4C4 -17.6 -6 -17.4 -13 -16z', lit);
      return [
        { s: k.sky(2, 3, 4, 6) + k.glow(622, 96, 270, 0.95) },
        { s: k.beams(622, 100, 340, 21, -112, 112, 0.34), move: 'shine', time: 7 },
        { s: k.puff(365, 440, 74, 130, [4, 6], 0.7) + k.puff(366, 806, 66, 150, [4, 6], 0.7) + k.puff(367, 220, 96, 140, [3, 5], 0.6), move: 'drift', time: 27 },
        {
          s:
            k.far(far, 4, 5, 160, 226, false) + k.peak(368, 620, 118, 190, 180, 236, [4, 3, 5], 0.06) + k.mist(186, 238, 6, 0.4) +
            path(soft(road), 'l6', 'fill="none" stroke-width="3.4" stroke-linecap="round" opacity=".6"') + people +
            // The house on the top of the mountains.
            k.glow(622, 100, 44, 0.9) + box(596, 100, 52, 20, 'f5') + box(604, 84, 36, 36, 'f6') + path('M600 85L622 71 644 85z', 'fg') + [607, 615, 623, 631].map((x) => box(x, 90, 4, 30, 'fg')).join('') + path('M618 120v-14a4 4.4 0 0 1 8 0v14z', 'f3') + box(592, 118, 60, 4, 'f4') +
            k.far(mid, 3, 4, 200, 240) + houses(369, mid, 760, 842, 2, 11, ['f5', 'f4', 'f2'], 0.2) + cypress(750, on(mid, 750) + 2, 28, 'f2') + cypress(852, on(mid, 852) + 2, 24, 'f2') + tree(370, 392, on(mid, 392) + 5, 32, 'f2', { lit: 'f3' }) + tree(371, 350, on(mid, 350) + 5, 28, 'f2', { lit: 'f3' }) + tree(372, 180, on(mid, 180) + 5, 34, 'f2', { lit: 'f3' }),
        },
        {
          s:
            path(soft(field) + 'V302H0z', '', k.down(232, 296, [[3], [2, 1, 0.35], [0]])) + path(furrows, 'l1', 'fill="none" stroke-width="2.4" opacity=".6"') + path(furrows, 'l4', 'fill="none" stroke-width=".8" opacity=".5" transform="translate(3 0)"') +
            // Two oxen, the plough that was a sword, the man behind it.
            put(ox('f1', 'f3'), 652, 268, 1.12) + put(ox('f0', 'f3'), 640, 272, 1.18) + path('M650 243l13 -3 1 3 -13 3z', 'f4') + path('M626 254L560 262l-.4 -2.4L626 250z', 'f0') + path('M546 236L562 262 574 274 588 277 572 279 556 266 543 238z', 'f0') + path('M562 262L574 274 592 278.4 570 280.4 556 267z', 'fg') + path('M592 278q8 -4 14 0 6 4 12 1', 'l1', 'fill="none" stroke-width="2.4"') +
            put(elder('f0', 'f4', { arm: 'out' }), 524, 274, 3.9),
        },
        { s: path(bird(552, 226, 6) + bird(706, 126, 8) + bird(722, 118, 6) + bird(736, 130, 6), 'f1'), move: 'glide', time: 15 },
        {
          s:
            // Everyone under his own vine and fig tree.
            tree(373, 806, 288, 88, 'f0', { lit: 'f2', lean: -0.04 }) + put(elder('f0', 'f3'), 776, 287, 2.9) + put(person('f0', { veil: true }), 840, 287, 2.7) + tree(374, 418, 290, 60, 'f0', { lit: 'f2' }) + tree(375, 90, 292, 70, 'f0', { lit: 'f1' }) +
            k.far(front, 0, 0, 282, 300) + path(grass(376, front, 140, 13), 'f0') + path(stones(377, front, 10, 7), 'f0'),
        },
      ];
    },
  },
  {
    text: 'Auffahren mit Flügeln wie Adler',
    ref: 'Jesaja 40',
    focus: 604,
    tile: [498, 26, 212],
    draw(k) {
      const back = ridge(381, 206, 34, { length: 80 });
      const front = ridge(382, (x) => 286 - 10 * Math.exp(-(((x - 780) / 90) ** 2)), 5, { length: 90 });
      // One wing out of rows of feathers, from the shoulder outwards. `side` 1 is the near one, on the right.
      const wing = (side: 1 | -1, lift: number) => {
        const at = (t: number): P => [side * (4 + t * 96), -4 - Math.sin(t * 2.3) * lift - t * lift * 0.22];
        let far = '';
        let near = '';
        let small = '';
        for (let i = 0; i < 17; i++) {
          const t = 0.1 + (i / 16) * 0.9;
          const [x, y] = at(t);
          // The hand feathers spread like fingers, those near the body point back.
          const turn = side > 0 ? 100 - t ** 1.6 * 92 : 80 + t ** 1.6 * 92;
          const l = 33 + Math.sin(t * 2.6) * 13 + (t > 0.72 ? (t - 0.72) * 34 : 0);
          far += leaf(x, y + 2, l, turn, 0.13);
          if (i < 15) near += leaf(x, y + 1, l * 0.58, turn + side * 3, 0.17);
          if (i < 14) small += leaf(x, y, l * 0.33, turn + side * 6, 0.24);
        }
        const arm = soft([0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(at)) + soft([1, 0.9, 0.75, 0.6, 0.45, 0.3, 0.15, 0].map((t) => [at(t)[0], at(t)[1] + 8 * (1 - t) + 3] as P)).replace('M', 'L') + 'z';
        return path(far, side > 0 ? 'f0' : 'f1') + path(near, side > 0 ? 'f2' : 'f2') + path(small, side > 0 ? 'f4' : 'f3') + path(arm, side > 0 ? 'f1' : 'f1');
      };
      const body =
        path('M-10 26C-14 34 -20 42 -28 47L-19 47 -14 52 -9 48 -3 52 0 45C4 40 7 32 8 24z', 'f1') + path('M-24 45l9 -12M-14 49l6 -14M-5 49l2 -13', 'l4', 'fill="none" stroke-width="1" opacity=".7"') +
        path('M-10 -6C-14 6 -14 18 -10 28C-4 32 4 31 9 26C14 16 14 4 11 -6z', 'f1') + path('M-6 -2C-9 8 -9 18 -6 26M0 0C-2 10 -2 18 0 27M6 -2C6 8 6 16 5 25', 'l3', 'fill="none" stroke-width="1.1" opacity=".7"') +
        path('M-9 -4C-9 -14 -3 -21 5 -22C12 -22.6 17 -19 18 -14C15 -8 11 -4 11 0C5 3 -4 2 -9 -4z', 'fg') + path('M16.6 -18.6C22 -19 26.4 -15.6 26 -9.6C23.6 -12 20.4 -12.6 17 -12.4z', 'f5') + path('M17 -12.4C19 -12.6 21 -12.4 22.6 -11.6L17.4 -10.6z', 'f4') + circle(12, -16.4, 1.7, 'f0') + path('M8 -19.4L15 -18', 'l1', 'fill="none" stroke-width="1.3"') + path('M-7 -6l4 5 1 -5 4 5.4 1 -5.6 4 4.6 2 -5', 'l5', 'fill="none" stroke-width="1"');
      return [
        { s: k.sky(2, 3, 4, 6) + k.glow(690, 92, 260, 0.9) + circle(690, 92, 42, 'fg') + veil(560, 44, 170, 6, 'fg', 'opacity=".3"') + veil(810, 130, 170, 6, 'fg', 'opacity=".4"') + veil(290, 70, 240, 7, 'f6', 'opacity=".4"') },
        { s: k.beams(690, 92, 340, 19, -180, 180, 0.2), move: 'shine', time: 8 },
        {
          s:
            k.far(back, 4, 5, 172, 260, false) + k.peak(383, 246, 136, 170, 160, 286, [4, 3, 5]) + k.peak(384, 800, 142, 130, 150, 286, [4, 3, 5], 0.1) + path('M246 136L228 158 236 156 243 166 250 157 262 161z', 'fg') + path('M800 142L785 161 792 159 799 168 805 160 816 164z', 'fg') + k.mist(190, 280, 6, 0.5) +
            k.peak(385, 470, 178, 150, 140, 300, [3, 2, 4]) + k.peak(386, 706, 194, 120, 120, 300, [3, 2, 4]) + k.peak(387, 60, 186, 150, 130, 300, [3, 2, 4]) + path('M470 178L458 193 465 191 470 199 476 192 485 195z', 'fg', 'opacity=".9"') + path('M706 194L696 206 702 205 706 211 711 205 718 208z', 'fg', 'opacity=".9"'),
        },
        { s: smoke(388, 330, 254, 340, 42, 24, ['f5', 'f6', 'fg']) + smoke(389, 640, 258, 330, 40, 24, ['f5', 'f6', 'fg']) + smoke(390, 850, 250, 230, 42, 16, ['f5', 'f6', 'fg']) + smoke(391, 80, 252, 260, 42, 18, ['f5', 'f6', 'fg']), move: 'drift', time: 30 },
        { s: put(wing(-1, 46) + wing(1, 46) + body, 604, 130, 1.12, { turn: -7 }), move: 'float', time: 9 },
        { s: put(path(bird(0, 0, 10), 'f1'), 452, 92, 1) + put(path(bird(0, 0, 7), 'f1'), 474, 80, 1) + put(path(bird(0, 0, 8), 'f1'), 772, 176, 1), move: 'glide', time: 18 },
        { s: smoke(392, 480, 286, 460, 40, 26, ['f2', 'f3', 'f4']) + smoke(393, 810, 288, 340, 40, 20, ['f2', 'f3', 'f4']) + smoke(394, 140, 286, 400, 40, 24, ['f2', 'f3', 'f4']) + k.far(front, 0, 0, 270, 300) + path(stones(395, front, 26, 12), 'f0') + cypress(782, on(front, 782) + 2, 22, 'f0') + cypress(796, on(front, 796) + 2, 30, 'f0') + cypress(808, on(front, 808) + 2, 18, 'f0') + box(-2, 262, 904, 42, '', k.down(262, 300, [[0, 0], [0]])) },
      ];
    },
  },
  {
    text: 'Der Mandelzweig',
    ref: 'Jeremia 1',
    tile: [494, 30, 212],
    draw(k) {
      const far = ridge(401, 208, 22, { length: 120 });
      const mid = ridge(402, 232, 9, { length: 150 });
      const front = ridge(403, 284, 5, { length: 120 });
      const d = dice(404);
      // A blossom out of five petals with a notch, 10 across.
      const round = (draw: (at: (x: number, y: number) => string) => string) =>
        Array.from({ length: 5 }, (_, i) => {
          const [c, s] = [Math.cos(i * 1.2566), Math.sin(i * 1.2566)];
          return draw((x, y) => `${(x * c - y * s).toFixed(2)} ${(x * s + y * c).toFixed(2)}`);
        }).join('');
      const petals5 = round((p) => `M${p(0, 0)}C${p(-3.6, -1)} ${p(-3.9, -5)} ${p(-1.4, -6.5)}L${p(0, -5.5)} ${p(1.4, -6.5)}C${p(3.9, -5)} ${p(3.6, -1)} ${p(0, 0)}z`);
      const edges = round((p) => `M${p(-1.9, -1.9)}L${p(-2.7, -4.6)}`);
      const threads = round((p) => `M${p(0, -0.6)}L${p(0, -3.3)}M${p(0, 0)}L${p(1.7, -2)}`);
      const heads = round((p) => `M${p(0, -3.3)}L${p(0, -3.31)}M${p(1.7, -2)}L${p(1.71, -2)}`);
      const blossom = (x: number, y: number, s: number, turn: number, light = true) =>
        put(path(petals5, light ? 'fg' : 'f6') + path(edges, light ? 'l6' : 'l5', 'fill="none" stroke-width=".4"') + path(threads, 'l4', 'fill="none" stroke-width=".4"') + path(heads, 'l3', 'fill="none" stroke-width="1" stroke-linecap="round"') + circle(0, 0, 1.2, 'f3'), x, y, s, { turn });
      const bud = (x: number, y: number, s: number, turn: number) => put(path('M0 0C-2.4 -1.4 -2.4 -4.4 0 -6.4C2.4 -4.4 2.4 -1.4 0 0z', 'fg') + path('M0 .6C-2 0 -2.4 -1.8 -1.8 -3L0 -1.6 1.8 -3C2.4 -1.8 2 0 0 .6z', 'f2'), x, y, s, { turn });
      const branch = (pts: P[], w: number) => {
        const a = pts.map(([x, y], i) => [x, y - w * (1 - i / pts.length) * 0.5] as P);
        const b = pts.map(([x, y], i) => [x, y + w * (1 - i / pts.length) * 0.5] as P).reverse();
        return soft(a) + soft(b).replace('M', 'L') + 'z';
      };
      const main: P[] = [[912, 74], [850, 88], [800, 80], [750, 98], [704, 96], [656, 116], [612, 118], [566, 138], [524, 142], [486, 158], [452, 158]];
      const twigs: P[][] = [[[800, 82], [776, 58], [768, 34], [748, 12]], [[704, 97], [690, 70], [664, 52], [656, 26]], [[750, 97], [736, 124], [742, 150], [728, 172]], [[656, 115], [640, 140], [644, 164], [630, 184]], [[612, 119], [600, 92], [576, 76], [566, 50]], [[566, 137], [556, 160], [532, 178]], [[524, 142], [508, 118], [484, 104]], [[850, 87], [846, 118], [862, 144]], [[664, 52], [640, 44], [622, 24]]];
      const flowers: [number, number, number][] = [[748, 14, 2], [768, 38, 2.4], [656, 28, 2.3], [666, 54, 2.7], [688, 72, 2], [622, 26, 1.9], [566, 52, 2.3], [578, 78, 2.7], [600, 96, 2.1], [742, 148, 2.4], [728, 170, 1.9], [644, 160, 2.5], [632, 182, 1.9], [534, 176, 2.1], [556, 158, 2.2], [486, 104, 2.1], [508, 120, 2.4], [452, 158, 2.1], [488, 156, 2.6], [612, 118, 3], [700, 98, 2.9], [656, 114, 2.4], [752, 96, 2.7], [808, 80, 2.8], [858, 88, 2.5], [858, 142, 2.2], [846, 116, 2.1], [566, 138, 2.6]];
      let petals = '';
      for (let i = 0; i < 26; i++) petals += put(path('M0 0C-2.4 -1.6 -2.4 -5 0 -6.6C2.4 -5 2.4 -1.6 0 0z', i % 3 ? 'fg' : 'f6'), d.in(400, 860), d.in(120, 262), d.in(0.7, 1.4), { turn: d.in(0, 360) });
      return [
        { s: k.sky(1, 2, 3, 5) + stars(405, 130, 120).join('') + k.glow(566, 120, 250, 0.7) + circle(566, 120, 64, 'f6', 'opacity=".5"') + circle(566, 120, 56, 'fg', 'opacity=".92"') },
        { s: k.puff(406, 300, 90, 160, [2, 4], 0.6) + k.puff(407, 760, 208, 150, [3, 5], 0.4) + k.puff(408, 120, 60, 120, [2, 4], 0.6), move: 'drift', time: 30 },
        {
          s:
            k.far(far, 3, 4, 186, 246, false) + k.far(mid, 2, 2, 222, 262) + k.mist(206, 262, 5, 0.35) + houses(409, mid.map(([x, y]) => [x, y + 4] as P), 446, 560, 3, 12, ['f4', 'f3', 'f1'], 0.45) + cypress(436, on(mid, 436) + 4, 30, 'f1') + cypress(572, on(mid, 572) + 4, 34, 'f1') + cypress(582, on(mid, 582) + 4, 24, 'f1') +
            put(elder('f0', 'f4', { arm: 'up' }), 676, 284, 3.5),
        },
        { s: petals, move: 'fall', time: 14 },
        { s: path(branch(main, 17) + twigs.map((t) => branch(t, 7)).join(''), 'f0') + path(branch(main.map(([x, y]) => [x, y - 2.6] as P), 4), 'f2', 'opacity=".8"') + flowers.map(([x, y, s], i) => bud(x + d.in(-16, 16), y + d.in(-13, 13), s * 0.7, d.in(-70, 70)) + (i % 2 ? blossom(x + d.in(-10, 10), y + d.in(-10, 10), s * 0.8, d.in(0, 72), false) : '') + blossom(x, y, s, d.in(0, 72))).join(''), move: 'sway', at: [900, 76], time: 11 },
        { s: k.far(front, 0, 0, 276, 300) + path(grass(410, front, 190, 15), 'f0') + tree(411, 90, 290, 70, 'f0') + group(tree(412, 196, 290, 48, 'f0'), 'opacity=".9"') + box(-2, 268, 904, 36, '', k.down(268, 300, [[0, 0], [0]])) },
      ];
    },
  },
];

export default scenes;
