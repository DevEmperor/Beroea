// January to June of the first year. What each picture shows is read in its month.
import { bird, box, bright, bush, camel, circle, crowd, dice, elder, flame, glitter, grass, group, line, milkyWay, moon, on, oval, palm, path, person, put, ridge, sheep, smoke, soft, stars, stones, tent, tree, veil, type P, type Scene } from './kit.ts';

/** A pair of elephants, giraffes and so on, 10 high, walking to the right. */
const elephant = (c: string) =>
  path('M-6 0L-6.2 -4.2C-6.6 -7 -5 -9 -2 -9.2C.4 -9.4 2 -9 3 -8.6C4 -9.8 6.4 -9.8 7.3 -8.2C8 -7 8 -5.6 8 -4.2C8 -2.8 8.5 -2 9.4 -2.2L9.6 -1.5C8 -.9 7 -2 6.9 -4L6.6 -5.2C5.8 -4.4 5 -4.2 4.2 -4.2L4 0H1.9L1.6 -3.2H-1.8L-2 0H-4L-4.4 -2.6 -4.2 0z', c);
const giraffe = (c: string) =>
  path('M-3.4 0L-3.2 -5C-3.8 -6.6 -2.8 -8 -1.2 -8.4L1.2 -9C2 -9.4 2.4 -10.4 2.8 -12L4 -16.4C4.2 -17.3 5 -17.6 5.6 -17.2L7.6 -16C7.9 -15.7 7.7 -15.3 7.3 -15.3L5.4 -15.5 4.2 -10.6C3.8 -8.4 3.2 -6.8 2.4 -5.8L2.6 0H1.7L1.2 -4.6 .8 0H0L-.2 -5H-1.8L-2.4 0z', c);

const scenes: Scene[] = [
  {
    text: 'Der Bogen über der Arche',
    ref: '1. Mose 9',
    tile: [622, 30, 212],
    draw(k) {
      const far = ridge(11, 196, 26, { length: 120 });
      const mid = ridge(12, (x) => 236 - 26 * Math.exp(-(((x - 610) / 130) ** 2)), 9, { length: 210 });
      const front = ridge(13, (x) => 276 + 12 * Math.cos((x - 420) / 120), 7, { length: 140 });
      const BOW: [number, string][] = [[178, 'l4'], [170, 'l5'], [162, 'l6'], [154, 'lg'], [146, 'l6'], [138, 'l5'], [130, 'l4']];
      const bow = group(
        BOW.map(([r, c]) => circle(600, 226, r, c, 'fill="none" stroke-width="8.6"')).join(''),
        k.fade(600, 226, 200),
      );
      // The ark: a long hull of planks with a house on it.
      const hull = 'M516 196C520 216 536 226 560 228H660C684 226 700 216 706 194C660 204 566 206 516 196z';
      const ark =
        path(hull, 'f1') +
        path('M516 196C566 206 660 204 706 194C705 199 703 204 700 208C652 216 570 217 521 209C518 204 517 200 516 196z', 'f2') +
        path('M524 213C574 220 648 220 696 213M534 220C580 226 640 226 687 219M560 202l-4 24M592 204l-2 24M624 204l0 24M656 202l3 25M684 198l-2 22', 'l0', 'fill="none" stroke-width=".9" opacity=".6"') +
        path('M546 178h126v23C632 205 586 205 546 201z', 'f2') +
        path('M646 178h26v23l-26 2z', 'f1') +
        path('M536 179L556 161H664L684 179z', 'f1') +
        path('M536 179L556 161H640L626 179z', 'f3') +
        path('M546 173h86M551 167h86', 'l1', 'fill="none" stroke-width=".8" opacity=".55"') +
        Array.from({ length: 6 }, (_, i) => box(556 + i * 14, 184, 6, 7, i % 3 === 1 ? 'fg' : 'f0', 'rx="1.2"')).join('') +
        // The door is open, and down the ramp they come.
        path('M598 228v-18a5 5 0 0 1 5 -5h10a5 5 0 0 1 5 5v18z', 'fg') +
        path('M596 227h24l30 25h-25z', 'f3') +
        path('M602 232h22M608 237h22M614 242h23M620 247h23', 'l1', 'fill="none" stroke-width=".9" opacity=".6"');
      const pairs =
        put(elephant('f0'), 676, on(mid, 676) + 14, 1.75) + put(elephant('f0'), 706, on(mid, 706) + 13, 1.45) +
        put(giraffe('f0'), 742, on(mid, 742) + 12, 1.55) + put(giraffe('f0'), 762, on(mid, 762) + 12, 1.35) +
        put(sheep('f5', 'f0', false), 637, 243, 0.95) + put(sheep('f4', 'f0'), 654, 254, 1);
      return [
        {
          s:
            k.sky(2, 3, 4, 5) + k.glow(600, 230, 250, 0.55) + bow +
            circle(600, 226, 212, 'l6', 'fill="none" stroke-width="7" opacity=".12"') +
            k.puff(3, 176, 74, 150, [3, 5], 0.6) + k.puff(5, 330, 50, 92, [3, 5], 0.45),
        },
        { s: k.puff(4, 846, 86, 126, [4, 6], 0.75) + k.puff(9, 436, 98, 78, [4, 6], 0.7), move: 'drift', time: 26 },
        {
          s:
            k.far(ridge(10, 178, 40, { length: 90 }), 4, 5, 140, 240, false) + k.far(far, 3, 4, 176, 260) +
            // What is left of the water, on the way out to the left.
            path('M0 226C90 220 190 224 268 230S420 240 470 252L330 270 0 262z', 'f5', 'opacity=".8"') + path(glitter(8, 226, 256, 46, undefined, 6, 330), 'fg', 'opacity=".75"') +
            k.far(mid, 2, 1, 206, 290) + bush(1, 470, on(mid, 470) + 3, 20, 'f1') + tree(2, 500, on(mid, 500) + 3, 26, 'f1', { lit: 'f3' }) + tree(5, 800, on(mid, 800) + 3, 34, 'f1', { lit: 'f3', lean: 0.06 }) +
            tree(7, 836, on(mid, 836) + 3, 24, 'f1', { lit: 'f3' }) + ark + pairs,
        },
        { s: put(path('M0 0C-3 -2 -6 -6 -11 -6.4C-9 -4 -8 -2 -5 .6C-7.4 1.2 -9 2.4 -10 3.6C-6 3.4 -3 3.6 0 2.6C2 2.4 4 1 6 .8L4.4 -.9C3 -1.8 1.4 -1 0 0zM-1 -.4C0 -4 2 -7.6 6 -9.4C5.8 -6 4.6 -3 2.4 -.6z', 'fg') + path('M5.6 .6q2.6 .4 4.4 2.8M7 1l.8 -1.6M8.2 1.7l1.6 -1', 'l2', 'fill="none" stroke-width=".7"'), 474, 128, 1.35), move: 'glide', time: 11 },
        { s: k.far(front, 1, 0, 262, 300) + path(grass(4, front, 190, 11), 'f1') + path(grass(5, front, 120, 8), 'f2', 'opacity=".7"') + path(stones(6, front, 14, 6), 'f0') },
      ];
    },
  },
  {
    text: 'Orion über der Karawane',
    ref: 'Hiob 9',
    focus: 604,
    tile: [498, 22, 200],
    draw(k) {
      const [a, b, c] = stars(21, 300, 215);
      // Where the stars really stand, ten arc minutes to a line.
      const O: Record<string, [number, number, number]> = { bet: [-33.6, -51.8, 3.3], bel: [19, -44.5, 2.6], min: [7, 2.1, 2.4], aln: [-0.4, 8.4, 2.5], alt: [-8.3, 13.6, 2.4], sai: [-20.6, 67.7, 2.4], rig: [37.6, 57.4, 3.5], mei: [1.5, -69.5, 1.6] };
      const at = (n: string): P => [592 + O[n][0], 98 + O[n][1]];
      const lines = [['mei', 'bet', 'alt', 'sai'], ['mei', 'bel', 'min', 'rig'], ['bet', 'bel'], ['min', 'aln', 'alt'], ['sai', 'rig']].map((l) => line(l.map(at))).join('');
      const dune = ridge(24, (x) => 226 + 15 * Math.sin((x - 520) / 95), 5, { length: 260, octaves: 2 });
      const front = ridge(25, (x) => 262 + 16 * Math.sin((x - 90) / 130), 5, { length: 240, octaves: 2 });
      const back = ridge(23, (x) => 208 + 9 * Math.sin(x / 70), 5, { length: 200, octaves: 2 });
      const train: [number, number][] = [[474, 1.55], [512, 1.65], [552, 1.6], [591, 1.7], [630, 1.6]];
      return [
        { s: k.sky(0, 0, 1, 2, 4) + milkyWay(k, 5, [-10, 214], [500, -10], 40, 420) + a },
        { s: b, move: 'twinkle', time: 5 },
        { s: c, move: 'twinkle', time: 6.4, wait: 2.6 },
        {
          s:
            path(lines, 'l5', 'fill="none" stroke-width=".8" opacity=".5"') +
            Object.values(O).map(([x, y, r]) => k.glow(592 + x, 98 + y, r * 4.6, 0.5) + circle(592 + x, 98 + y, r, 'fg')).join('') +
            [[-5, 24, 1], [-5.6, 28, 1.3], [-6, 32, 0.9]].map(([x, y, r]) => circle(592 + x, 98 + y, r, 'fg')).join('') +
            k.glow(706, 62, 34, 0.24) + [[700, 58, 1.8], [706, 63, 2.1], [711, 57, 1.5], [703, 67, 1.4], [713, 65, 1.6], [708, 70, 1.2], [718, 61, 1.1]].map(([x, y, r]) => circle(x, y, r, 'fg')).join('') +
            k.glow(790, 78, 92, 0.32) + moon(790, 78, 23),
        },
        {
          s:
            k.far(ridge(22, 196, 20, { length: 100 }), 2, 3, 180, 236, false) + k.far(back, 2, 1, 204, 252) + k.far(dune, 1, 0, 214, 276) +
            // The side of the dune that faces the moon.
            path(soft(dune) + soft(dune.slice().reverse().map(([x, y]) => [x, y + 5 + 4 * Math.sin(x / 47)] as P)).replace('M', 'L') + 'z', '', k.down(380, 900, [[3, 0], [3, 0.75], [4, 0.6]], true)) +
            train.map(([x, s], i) => put(camel('f0', i % 2 ? 'f3' : 'f4'), x, on(dune, x) + 1.6, s)).join('') +
            [492, 572, 652].map((x, i) => put(person('f0', { staff: i !== 1, veil: i === 1 }), x, on(dune, x) + 1.6, 1.25)).join('') +
            path('M485 215Q490 219 498 216M524 214Q532 219 538 214M564 215Q571 219 577 215M603 216Q610 221 616 217', 'l0', 'fill="none" stroke-width=".6"'),
        },
        { s: k.far(front, 0, 0, 250, 300) + path(soft(front) + soft(front.slice().reverse().map(([x, y]) => [x, y + 3 + 2 * Math.sin(x / 61)] as P)).replace('M', 'L') + 'z', '', k.down(240, 860, [[2, 0], [3, 0.6], [2, 0]], true)) + path(grass(9, front, 26, 13, 690, 860), 'f0') + path(grass(10, front, 22, 12, 60, 200), 'f0') },
      ];
    },
  },
  {
    text: 'Der Weg durchs Meer',
    ref: '2. Mose 14',
    tile: [490, 52, 220],
    draw(k) {
      const d = dice(31);
      // Two walls of water, each a sheaf of long waves that lean away from the path.
      const wall = (side: 1 | -1) => {
        const X = (v: number) => 600 + side * v;
        const edge = (t: number, u: number): P => {
          // t: from the far end to the front and past us, u: from the foot to the crest
          const near = (t * 1.6) ** 1.9;
          const foot = 13 + near * 210;
          const high = 34 + near * 262;
          const wave = Math.sin(t * 34 + u * 8 + side) * (1.2 + near * 5) + Math.sin(t * 13 - u * 5) * near * 6;
          return [X(foot + u * (16 + near * 150)), 186 + near * 116 - u * high + wave * Math.min(1, u * 4)];
        };
        const row = (u: number) => Array.from({ length: 48 }, (_, i) => edge(i / 47, u));
        let s = path(soft(row(0)) + soft(row(1).reverse()).replace('M', 'L') + 'z', '', k.down(X(12), X(600), [[5], [4, 1, 0.12], [3, 1, 0.34], [2, 1, 0.62], [1]], true));
        // One band behind the other: light falls through some, others lie in the deep.
        for (let i = 0; i < 13; i++) {
          const u = 0.03 + (i / 13) * 0.94;
          const [low, high] = [row(u), row(u + d.in(0.02, 0.055)).reverse()];
          s += path(soft(low) + soft(high).replace('M', 'L') + 'z', i % 2 ? 'f5' : 'f1', `opacity="${(i % 2 ? d.in(0.16, 0.34) : d.in(0.16, 0.3)).toFixed(2)}"`);
        }
        let foam = '';
        for (let i = 0; i < 90; i++) {
          const [x, y] = edge(d.next() ** 0.6, d.next());
          const w = 2 + ((302 - 186) / 116) * d.in(1, 9);
          foam += `M${x.toFixed(1)} ${y.toFixed(1)}q${(side * w * 0.5).toFixed(1)} ${(-w * 0.42).toFixed(1)} ${(side * w).toFixed(1)} ${(-w * 0.5).toFixed(1)}`;
        }
        s += path(foam, 'lg', 'fill="none" stroke-width="1" stroke-linecap="round" opacity=".4"');
        // The crest, about to fall and held.
        const crest = row(1);
        s += path(soft(crest) + soft(crest.slice().reverse().map(([x, y], i) => [x - side * (2 + (47 - i) * 0.3), y + 3 + (47 - i) * 0.3 + (i % 2) * 3] as P)).replace('M', 'L') + 'z', 'fg', 'opacity=".82"');
        return s;
      };
      const fish = (x: number, y: number, s: number, flip = false, c = 'f1') => put(path('M-6 0C-3.4 -3.4 2 -3.4 5.4 0C2 3.2 -3.4 3.2 -6 0zM-5 0L-9.4 -3.2C-8.6 -1 -8.6 1 -9.4 3.2z', c) + circle(3, -0.7, 0.6, 'fg'), x, y, s, { flip });
      const floor: P[] = Array.from({ length: 41 }, (_, i) => [i * 22.5, 268 + Math.sin(i / 3) * 3]);
      return [
        { s: k.sky(1, 2, 4, 6) + k.glow(600, 150, 210, 0.9) },
        {
          s:
            path('M588 186L584 60Q581 20 592 -4H610Q620 24 616 62L612 186z', '', k.down(-10, 190, [['g', 0.15], ['g', 0.75, 0.4], ['g', 1]])) +
            path('M594 186Q590 120 597 60Q600 100 603 66Q611 120 606 186z', 'fg') + circle(600, 184, 26, '', k.round(600, 184, 26, [['g', 1], ['g', 0]])),
          move: 'flicker', at: [600, 186], time: 3.4,
        },
        { s: wall(-1) + wall(1) + path('M585 186H616L856 302H352z', '', k.down(184, 300, [[6], [4, 1, 0.3], [2, 1, 0.75], [1]])) + path(glitter(33, 200, 300, 34, { x: 600, spread: 100 }), 'fg', 'opacity=".55"') + path(stones(34, floor, 12, 5, 470, 730), 'f1') },
        { s: fish(766, 130, 1.7, true) + fish(802, 152, 1.3, true) + fish(748, 168, 1, true) + fish(420, 146, 1.6) + fish(384, 118, 1.2) + fish(180, 176, 2.2) + fish(236, 214, 1.5) + fish(90, 110, 1.8, true), move: 'drift', time: 17 },
        {
          s:
            [[600, 196, 0.55], [594, 199, 0.62], [606, 200, 0.66], [589, 206, 0.8], [601, 207, 0.86], [612, 209, 0.9], [581, 216, 1.1], [596, 218, 1.15], [610, 219, 1.2], [624, 221, 1.15], [570, 230, 1.5], [589, 233, 1.6], [609, 234, 1.65], [630, 233, 1.5]]
              .map(([x, y, s], i) => put(person('f0', { staff: i % 4 === 1, veil: i % 3 === 0, load: i % 5 === 2 }), x, y, s)).join('') +
            put(camel('f0', 'f2'), 552, 246, 1.9) + put(sheep('f2', 'f0', false), 650, 244, 1.25, { flip: true }) + put(sheep('f2', 'f0', false), 668, 249, 1.35, { flip: true }) +
            put(elder('f0', 'f3', { arm: 'up' }), 598, 268, 3.5) + path('M609 230L613.6 212', 'l0', 'stroke-width="1.7" stroke-linecap="round"') + path('M611.6 221L604 246', 'l0', 'stroke-width="1.7" stroke-linecap="round"'),
        },
        { s: path('M0 302V284Q220 262 450 290T900 280V302z', 'f0') },
      ];
    },
  },
  {
    text: 'Der Berg Sinai in Rauch und Feuer',
    ref: '2. Mose 19',
    tile: [500, 24, 210],
    draw(k) {
      const back = ridge(41, 196, 40, { length: 90 });
      const plain = ridge(43, 252, 6, { length: 200 });
      const front = ridge(44, (x) => 281 + 7 * Math.sin(x / 90), 5, { length: 120 });
      const camp: [number, number][] = [[430, 20], [462, 24], [500, 22], [538, 27], [580, 24], [622, 28], [664, 24], [704, 28], [744, 23], [784, 26], [824, 22], [390, 18], [346, 17], [300, 15], [254, 14]];
      return [
        { s: k.sky(1, 2, 3, 5) + k.glow(604, 62, 230, 0.7) + stars(45, 130, 150).join('') },
        { s: k.beams(604, 62, 330, 15, -118, 118, 0.34), move: 'shine', time: 6 },
        { s: k.far(back, 3, 4, 160, 250, false) + k.peak(47, 330, 118, 190, 170, 262, [3, 2, 4]) + k.peak(48, 842, 124, 150, 120, 262, [3, 2, 4], 0.2) + k.mist(190, 262, 5, 0.4) },
        { s: path('M590 60L612 60 604 82 616 82 594 118 600 92 588 92z', 'fg') + path('M664 74L676 76 668 92 676 93 658 120 662 100 655 99z', 'fg', 'opacity=".8"'), move: 'flash', time: 8 },
        { s: k.peak(46, 604, 52, 232, 236, 266, [2, 1, 3], 0.1) + k.mist(222, 268, 4, 0.35) },
        {
          s:
            put(flame('fg'), 604, 56, 1.9) + put(flame('fg'), 594, 60, 1.3) + put(flame('fg'), 615, 60, 1.45),
          move: 'flicker', at: [604, 60], time: 2.6,
        },
        { s: smoke(54, 540, 16, 190, 46, 26, ['f2', 'f3', 'f4'], [0.14, 0.2]) + smoke(55, 686, 12, 200, 44, 26, ['f2', 'f3', 'f4'], [-0.14, 0.2]), move: 'drift', time: 23 },
        { s: smoke(51, 556, 72, 104, 30, 20, ['f4', 'f5', 'fg'], [0.18, -0.16]) + smoke(52, 654, 68, 104, 30, 20, ['f4', 'f5', 'fg'], [-0.18, -0.16]), move: 'drift', time: 17, wait: 6 },
        {
          s:
            k.far(plain, 2, 1, 246, 300) + camp.map(([x, w], i) => tent(x, on(plain, x) + 4 + (i % 3) * 3, w, i % 2 ? 'f3' : 'f4', i % 2 ? 'f4' : 'f5', i % 4 === 1 ? 'fg' : 'f1')).join('') +
            crowd(46, plain, 560, 660, 9, 9, 'f0'),
        },
        { s: [520, 684, 402].map((x, i) => k.glow(x, on(plain, x) + 9, 17, 0.75) + put(flame('fg'), x, on(plain, x) + 12, 0.62 - i * 0.08)).join(''), move: 'flicker', at: [602, 262], time: 1.9 },
        { s: k.far(front, 1, 0, 274, 300) + path(stones(48, front, 26, 8), 'f0') + path(grass(49, front, 70, 9), 'f0') + tree(50, 836, on(front, 836) + 3, 44, 'f0', { flat: true }) + tree(52, 118, on(front, 118) + 3, 56, 'f0', { flat: true }) },
      ];
    },
  },
  {
    text: 'Die Stiftshütte unter der Wolke',
    ref: '4. Mose 9',
    tile: [498, 74, 204],
    draw(k) {
      const back = ridge(61, 200, 30, { length: 110 });
      const mid = ridge(62, 214, 13, { length: 150 });
      const plain = ridge(63, 224, 3, { length: 200 });
      const front = ridge(64, (x) => 284 + 6 * Math.sin(x / 80 + 1), 4, { length: 120 });
      // The court seen from the front and a little from above: far fence, sides, near fence with the gate.
      const post = (x: number, y: number, h: number) => box(x - 0.8, y - h, 1.6, h, 'f2') + circle(x, y - h, 1.2, 'fg');
      const cloth = (x1: number, y1: number, x2: number, y2: number, h1: number, h2: number, n: number, c: string) => {
        let s = '';
        for (let i = 0; i < n; i++) {
          const [a, b] = [i / n, (i + 1) / n];
          const X = (t: number) => x1 + (x2 - x1) * t;
          const Y = (t: number) => y1 + (y2 - y1) * t;
          const T = (t: number) => Y(t) - (h1 + (h2 - h1) * t);
          s += `M${X(a).toFixed(1)} ${Y(a).toFixed(1)}V${T(a).toFixed(1)}Q${X((a + b) / 2).toFixed(1)} ${(T((a + b) / 2) + 2.6).toFixed(1)} ${X(b).toFixed(1)} ${T(b).toFixed(1)}V${Y(b).toFixed(1)}z`;
        }
        return path(s, c);
      };
      const farFence = cloth(536, 222, 664, 222, 11, 11, 9, 'f4');
      const sides = cloth(536, 222, 492, 268, 11, 21, 6, 'f4') + cloth(664, 222, 708, 268, 11, 21, 6, 'f3');
      const near = cloth(492, 268, 568, 268, 21, 21, 4, 'f5') + cloth(632, 268, 708, 268, 21, 21, 4, 'f5') + cloth(568, 268, 632, 268, 21, 21, 1, 'f3');
      const posts = Array.from({ length: 5 }, (_, i) => post(492 + i * 19, 268, 22) + post(632 + i * 19, 268, 22)).join('');
      // The tent itself: boards, the coverings over it, the curtain with its five pillars.
      const hut =
        path('M570 244V206L580 188H620L630 206V244z', 'f2') +
        path('M568 208L579 186H621L632 208L629 222L625 209H575L571 222z', 'f3') +
        path('M579 186H621L625 194H575z', 'f4') +
        path('M575 209H625V244H575z', '', k.down(206, 246, [['g', 0.95], [6], [5]])) +
        path('M581 209V244M590.5 209V244M600 209V244M609.5 209V244M619 209V244', 'l2', 'fill="none" stroke-width="1.8"') +
        path('M583 215h6M592 215h6M602 215h6M611 215h6M583 220h6M592 220h6M602 220h6M611 220h6', 'l4', 'fill="none" stroke-width="1"') +
        path('M568 208L556 226M632 208L644 226M571 222L560 236M629 222L640 236', 'l5', 'fill="none" stroke-width=".7"');
      const altar = path('M590 262l2.4 -10h15.2l2.4 10z', 'f1') + path('M592 252l-1.6 -3M607.6 252l1.6 -3', 'l1', 'fill="none" stroke-width="1.4"') + path('M592 255h16', 'l3', 'fill="none" stroke-width=".8"');
      const camp: [number, number, number][] = [];
      const d = dice(65);
      for (let row = 0; row < 5; row++) {
        const y = 230 + row * 11.5;
        const w = 13 + row * 4.4;
        for (let x = 10 + d.in(0, 20); x < 895; x += w * d.in(1.45, 2.1)) if (Math.abs(x - 600) > 92 + row * 13) camp.push([x, y + d.in(-2, 2), w * d.in(0.85, 1.1)]);
      }
      const fires: [number, number][] = [[452, 262], [738, 251], [396, 244], [770, 264], [250, 258], [120, 242], [842, 240]];
      return [
        { s: k.sky(0, 1, 2, 4) + stars(66, 190, 170).join('') + k.glow(600, 170, 210, 0.42) },
        { s: k.far(back, 2, 3, 176, 236, false) + k.far(mid, 2, 2, 200, 240) + k.mist(196, 232, 4, 0.35) },
        // The pillar: cloud outside, fire within.
        { s: path('M592 192C586 150 588 110 578 66H622C612 110 614 150 608 192z', '', k.down(60, 194, [['g', 0.2], ['g', 0.95, 0.5], ['g', 1]])) + k.glow(600, 170, 60, 0.95), move: 'shine', time: 5 },
        {
          s:
            smoke(67, 600, 92, 40, 118, 24, ['f4', 'f5', 'fg'], [0.02, 0.24]) + smoke(68, 600, 158, 24, 50, 12, ['f5', 'f6', 'fg'], [0, 0.2]) +
            smoke(69, 548, 32, 150, 46, 26, ['f3', 'f4', 'f6'], [0.2, 0.2]) + smoke(70, 652, 28, 150, 46, 26, ['f3', 'f4', 'f6'], [-0.2, 0.2]) + smoke(71, 600, 44, 110, 48, 20, ['f4', 'f5', 'fg'], [0, 0.24]),
          move: 'sway', at: [600, 196], time: 15,
        },
        {
          s:
            k.far(plain, 1, 1, 220, 290) + path('M536 222H664L708 268H492z', '', k.down(220, 270, [[4], [3], [2]])) + farFence + sides + hut + altar +
            [[566, 250, 1], [634, 250, 1], [574, 258, 1.15], [622, 259, 1.15]].map(([x, y, s]) => put(person('f1', { veil: x > 600 }), x, y, s)).join('') + near + posts +
            camp.map(([x, y, w], i) => tent(x, y, w, i % 3 ? 'f2' : 'f3', x < 600 ? (i % 3 ? 'f3' : 'f4') : i % 3 ? 'f1' : 'f2', i % 6 === 2 ? 'fg' : '')).join(''),
        },
        { s: fires.map(([x, y], i) => k.glow(x, y - 2, 20, 0.7) + put(flame('fg'), x, y, 0.6 + (i % 3) * 0.1)).join('') + k.glow(600, 249, 16, 0.8) + put(flame('fg'), 600, 252, 0.85), move: 'flicker', at: [600, 252], time: 2.2 },
        { s: k.far(front, 0, 0, 280, 300) + path(stones(72, front, 22, 8), 'f0') + path(grass(73, front, 80, 10), 'f0') },
      ];
    },
  },
  {
    text: 'Mose sieht ins Land',
    ref: '4. Mose 27',
    tile: [500, 84, 206],
    draw(k) {
      const far = ridge(81, (x) => 140 + 12 * Math.sin(x / 130), 22, { length: 110 });
      const hills = ridge(82, 168, 15, { length: 130 });
      const low = ridge(83, 184, 8, { length: 160 });
      // The Jordan winds from the mountains down to the salt sea.
      const course: [number, number, number][] = [[676, 187, 1], [690, 191, 1.4], [668, 196, 2], [702, 202, 2.8], [668, 210, 4], [716, 220, 5.6], [676, 232, 8], [742, 248, 12], [716, 270, 18], [800, 304, 30]];
      const river = soft(course.map(([x, y, w]) => [x - w, y] as P)) + soft(course.slice().reverse().map(([x, y, w]) => [x + w, y + w * 0.12] as P)).replace('M', 'L') + 'z';
      const cliff: P[] = [[-4, 214], [70, 206], [150, 214], [230, 208], [300, 220], [366, 216], [420, 226], [470, 223], [516, 230], [546, 229], [560, 236], [552, 246], [566, 256], [556, 270], [572, 284], [566, 302]];
      const d = dice(84);
      let fields = '';
      for (let i = 0; i < 46; i++) {
        const t = d.next();
        const y = 194 + t * 84;
        const w = 8 + t * 34;
        const x = d.in(560, 900);
        fields += path(`M${x.toFixed(1)} ${y.toFixed(1)}l${w.toFixed(1)} ${(-w * 0.05).toFixed(1)} ${(w * 0.24).toFixed(1)} ${(w * 0.13).toFixed(1)} ${(-w * 1.05).toFixed(1)} ${(w * 0.06).toFixed(1)}z`, d.pick(['f4', 'f5', 'f3']), 'opacity=".55"');
      }
      let cracks = '';
      for (let i = 0; i < 26; i++) {
        const x = d.in(20, 540);
        cracks += `M${x.toFixed(1)} ${(236 + d.in(0, 40)).toFixed(1)}l${d.in(-6, 2).toFixed(1)} ${d.in(9, 20).toFixed(1)} ${d.in(-2, 8).toFixed(1)} ${d.in(8, 18).toFixed(1)}`;
      }
      const palms: [number, number, number][] = [[772, 226, 24], [786, 230, 29], [800, 227, 22], [650, 216, 16], [642, 218, 19], [826, 236, 30], [846, 233, 26], [630, 214, 14], [758, 222, 18], [868, 240, 33]];
      return [
        { s: k.sky(2, 3, 4, 6) + stars(85, 60, 80).join('') + k.glow(640, 150, 240, 0.85) },
        { s: k.beams(640, 158, 300, 13, -86, 86, 0.3), move: 'shine', time: 7 },
        { s: k.glow(700, 44, 44, 0.8) + bright(700, 44, 19), move: 'twinkle', time: 5 },
        {
          s:
            circle(640, 156, 26, 'fg') + veil(520, 78, 150, 5, 'f6', 'opacity=".5"') + veil(300, 62, 220, 6, 'f5', 'opacity=".4"') + veil(806, 92, 140, 5, 'f6', 'opacity=".45"') +
            k.far(far, 4, 5, 116, 196, false) + k.far(hills, 3, 4, 152, 204) + k.mist(166, 204, 6, 0.4) + k.far(low, 3, 2, 176, 280) + fields +
            // The salt sea to the south, behind the rocks.
            path('M-4 196C120 190 330 190 470 196C520 199 540 206 556 214L420 232 -4 226z', '', k.down(190, 230, [[6], [5]])) + path(glitter(86, 194, 216, 50, undefined, 0, 520), 'fg', 'opacity=".8"') +
            path(river, '', k.down(186, 300, [['g'], [6, 1, 0.4], [5]])),
        },
        { s: path(glitter(87, 206, 290, 30, { x: 706, spread: 26 }), 'fg', 'opacity=".85"'), move: 'shimmer', time: 6 },
        { s: palms.map(([x, y, h], i) => palm(i + 3, x, y, h, 'f1', i % 2 ? 0.14 : -0.1)).join('') + bush(4, 748, 226, 14, 'f1') + bush(5, 812, 233, 20, 'f1') + bush(6, 622, 215, 12, 'f1') + bush(7, 672, 262, 26, 'f1') + bush(8, 852, 270, 34, 'f1') },
        { s: path(bird(748, 104, 11) + bird(774, 94, 8) + bird(790, 110, 7) + bird(560, 118, 7), 'f1'), move: 'glide', time: 16 },
        {
          s:
            path(line(cliff) + 'H-4z', 'f1') + path(line(cliff.slice(7).map(([x, y]) => [x, y] as P)) + 'L520 302L532 280 516 262 528 244 500 236 470 238 440 232z', 'f2', 'opacity=".8"') +
            path(line(cliff.slice(0, 11)) + 'L540 233 516 234 470 227 420 230 366 220 300 224 230 212 150 218 70 210 -4 218z', 'f4', 'opacity=".75"') + path(cracks, 'l0', 'fill="none" stroke-width="1" opacity=".55"') +
            tree(9, 392, 222, 40, 'f0', { lean: 0.12 }) + path(grass(10, cliff.slice(0, 10), 44, 9, 0, 480), 'f0') + path(stones(11, cliff.slice(0, 10), 13, 8, 0, 490), 'f0') +
            put(elder('f0', 'f3', { staff: true }), 524, 232, 4.6) + put(elder('f0', 'f2', { arm: 'out' }), 482, 229, 4.1) +
            box(-2, 258, 904, 46, '', k.down(258, 300, [[0, 0], [0]])),
        },
      ];
    },
  },
];

export default scenes;
