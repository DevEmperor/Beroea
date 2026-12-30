// July to December of the second year. What each picture shows is read in its month.
import { bird, box, bright, bush, circle, courses, cypress, dice, dot, elder, flame, glitter, grass, houses, leaf, line, moon, on, oval, path, person, put, ridge, soft, stars, stones, teeth, tree, veil, type P, type Scene } from './kit.ts';

/** A lion that lies and looks to the right, 20 high. */
const lying = (c: string, mane: string, lit: string) =>
  path('M-22 0C-25 -5 -23 -12.6 -16 -14C-8 -15.4 -1 -13.6 5 -14.6L14 -6 21 -2.4 21 0z', c) + path('M-17 -12.6C-10 -14.4 -2 -12.8 4 -13.6C-1 -10.8 -9 -10.6 -15 -9.4z', lit, 'opacity=".7"') + path('M-21 -1.4C-28 -.6 -31 -4.4 -29.6 -9.6L-32 -11.4 -28.4 -13 -27.4 -9.4C-28 -5.6 -26 -4 -20.6 -4.8z', c) + path('M-18 0C-18.6 -5 -14 -8.6 -9.4 -7C-6 -5.6 -6 -2 -8 0z', lit, 'opacity=".35"') +
  path('M2 -11C.6 -20 5.4 -27.4 13 -27.6C20.6 -27.4 24 -21 22 -14.6C20.4 -8.8 16.6 -4.6 11.4 -4C6 -4 2.6 -6.8 2 -11z', mane) + path('M4 -14l-3.4 -1.4 3.4 -2zM5.6 -21l-3.6 -2.6 4.4 -.6zM10 -26.6l-1.6 -3.6 4.4 2.4zM5 -8l-3 1.4 3.6 1.6z', mane) +
  path('M10 -19C10 -23.4 13.6 -25 17 -24L17.6 -26 19.8 -23.4C22.8 -21.6 24.4 -19.4 25.6 -16.8C25.8 -14.8 24 -13.8 22 -13.8C19.4 -11.8 15 -11.8 12.6 -13.8z', c) + path('M19 -20.4l2.4 .5', 'lg', 'fill="none" stroke-width="1" stroke-linecap="round"') + path('M25.6 -16.8l-2.6 -.4 .8 1.8z', 'f0');
/** A lion that sits upright, looking to the right. */
const sitting = (c: string, mane: string, lit: string) =>
  path('M-12 0C-15 -6 -13 -14 -7 -20L4 -26 11 -16C11.4 -10 11 -5 12.4 -1.4L15.4 -.6V0H7.4L6.4 -9 3 -1 6 -.6V0z', c) + path('M-11 -1.6C-17 -.4 -20.6 -2.6 -20.6 -7L-22.4 -9.4 -18.8 -10 -18.4 -6.6C-18 -4.4 -15.4 -4 -11.6 -5.4z', c) + path('M-10 -3C-10.6 -9 -7 -13.6 -2 -13.4C2 -12 2 -6 -1 -1z', lit, 'opacity=".35"') +
  path('M-5 -20C-8 -28 -4 -37 4 -38.4C12 -39 17 -33 15.6 -26C14.4 -20 11 -14 5 -12C0 -12.4 -3.6 -15.6 -5 -20z', mane) + path('M-5 -23l-3.6 -.6 3 -2.6zM-2.4 -32l-3.4 -1.8 4.4 -1.4zM3 -14l-.6 3.8 3.4 -2.6z', mane) +
  path('M2.4 -30C2.4 -34.4 6 -36 9.4 -35L10 -37 12.2 -34.4C15.2 -32.6 16.8 -30.4 18 -27.8C18.2 -25.8 16.4 -24.8 14.4 -24.8C11.8 -22.8 7.4 -22.8 5 -24.8z', c) + path('M11.4 -31.4l2.4 .5', 'lg', 'fill="none" stroke-width="1" stroke-linecap="round"') + path('M18 -27.8l-2.6 -.4 .8 1.8z', 'f0');

const scenes: Scene[] = [
  {
    text: 'Eine Leuchte auf dem Weg',
    ref: 'Psalm 119',
    tile: [418, 98, 198],
    draw(k) {
      const far = ridge(421, 186, 28, { length: 110 });
      const mid = ridge(422, 206, 13, { length: 150 });
      const hill = ridge(423, (x) => 226 - 16 * Math.exp(-(((x - 700) / 110) ** 2)), 4, { length: 160 });
      const front = ridge(424, 288, 4, { length: 110 });
      const [a, b, c] = stars(425, 300, 180);
      // The path from our feet to the house on the hill.
      const way: [number, number, number][] = [[704, 211, 1], [690, 215, 1.7], [716, 220, 2.6], [672, 227, 4], [628, 234, 6], [664, 243, 9], [716, 252, 13], [650, 266, 21], [600, 284, 34], [600, 304, 46]];
      const road = soft(way.map(([x, y, w]) => [x - w, y] as P)) + soft(way.slice().reverse().map(([x, y, w]) => [x + w, y] as P)).replace('M', 'L') + 'z';
      const d = dice(426);
      let pebbles = '';
      for (let i = 0; i < 60; i++) {
        const t = d.next();
        const j = Math.min(8, Math.floor(t * 9));
        const f = t * 9 - j;
        const [x, y, w] = [0, 1, 2].map((n) => way[j][n] + (way[j + 1][n] - way[j][n]) * f);
        pebbles += dot(x + d.in(-0.85, 0.85) * w, y, 0.3 + w * 0.045);
      }
      const lamp =
        // A flat clay bowl, its rim pinched to a spout that holds the wick.
        path('M-46 -8C-47 6 -28 17 -4 17C20 17 40 4 50 -13L30 -4H-30z', '', k.down(-46, 50, [[3], [4, 1, 0.35], [5, 1, 0.8], ['g']], true)) + path('M-46 -8C-42 -17 -22 -21 -2 -20.4C12 -20 24 -17 33 -15.4C40 -14.4 46 -14.4 51 -14.6C46 -10 38 -6.6 30 -4C18 0 4 2.4 -10 2C-28 1.6 -43 -2 -46 -8z', 'f5') +
        path('M-37 -8.4C-33 -14 -18 -16.6 -2 -16C10 -15.4 20 -13.6 28 -11.8L44 -13C36 -8.6 28 -6 20 -4.4C10 -2.2 0 -1.4 -10 -1.8C-24 -2.2 -35 -4.4 -37 -8.4z', 'f1') + path('M-30 -7.4C-24 -11 -10 -12.6 2 -12C14 -11.4 22 -10 28 -9.2C20 -6 4 -4 -8 -4.2C-18 -4.4 -28 -5.4 -30 -7.4z', 'f4') + path('M-16 -9.6C-6 -11.4 8 -11 16 -9.6', 'lg', 'fill="none" stroke-width="1.2" stroke-linecap="round" opacity=".8"') +
        path('M6 -8.6C20 -8 34 -10 49 -16.6', 'l0', 'fill="none" stroke-width="2.6" stroke-linecap="round"') + path('M-42 2C-30 11 -14 14 0 13.6C16 13 30 6 40 -4', 'l2', 'fill="none" stroke-width="1" opacity=".5"');
      return [
        { s: k.sky(0, 0, 1, 3) + a + k.glow(704, 170, 150, 0.55) },
        { s: b, move: 'twinkle', time: 5.5 },
        { s: c, move: 'twinkle', time: 7, wait: 3 },
        {
          s:
            k.far(far, 1, 2, 160, 226, false) + k.far(mid, 1, 2, 194, 232) + k.mist(186, 230, 3, 0.4) + k.far(hill, 1, 0, 212, 292) +
            // The house at the end, with its lit window.
            k.glow(706, 200, 40, 0.9) + box(692, 192, 24, 20, 'f3') + box(707, 192, 9, 20, 'f2') + path(teeth(690, 192, 28, 3), 'f3') + path('M697 212v-9a4 4.4 0 0 1 8 0v9z', 'fg') + box(709.6, 199, 4, 4, 'fg') + cypress(684, 212, 28, 'f0') + cypress(724, 213, 34, 'f0') + cypress(733, 215, 24, 'f0') +
            path(road, '', k.down(210, 302, [['g', 0.95], [5, 0.95, 0.35], [6, 1, 0.75], [5]])) + path(pebbles, 'f2', 'opacity=".55"') +
            tree(427, 786, 238, 62, 'f0', { lit: 'f1' }) + tree(428, 840, 246, 74, 'f0', { lit: 'f1' }) + tree(429, 434, 244, 58, 'f0', { lit: 'f1' }) + tree(430, 372, 250, 72, 'f0', { lit: 'f1' }) + tree(431, 220, 248, 66, 'f0', { lit: 'f1' }) + bush(1, 470, 246, 30, 'f0') + bush(2, 760, 244, 34, 'f0'),
        },
        {
          s:
            // A walker with a lantern; the light reaches just the next steps.
            `<g transform="translate(654 262) scale(1 .2)">${k.glow(0, 0, 74, 0.9)}</g>` + put(elder('f0', 'f4', { staff: true }), 640, 264, 3.7, { flip: false }) + path('M654 243L661 240', 'l0', 'fill="none" stroke-width="2"') + path('M658 241h6l1.6 9h-9.2z', 'fg') + path('M661 241v-3', 'l0', 'fill="none" stroke-width="1.2"') + k.glow(661, 246, 36, 0.9),
        },
        { s: k.glow(520, 224, 118, 0.62) + put(flame('fg', 'f5'), 519, 233, 3.1), move: 'flicker', at: [519, 233], time: 2.8 },
        {
          s:
            path('M404 302L420 276 446 266 486 262 530 266 560 278 578 302z', 'f0') + path('M420 276L446 266 486 262 530 266 520 271 470 268 436 274z', 'f3', 'opacity=".8"') + put(lamp, 470, 247, 0.98) + put(flame('fg', 'f5'), 519, 233, 2.6) +
            k.far(front, 0, 0, 282, 300) + path(grass(432, front, 180, 17), 'f0') + path(grass(433, front, 60, 24, 380, 480), 'f0'),
        },
      ];
    },
  },
  {
    text: 'Alle Morgen neu',
    ref: 'Klagelieder 3',
    tile: [480, 62, 214],
    draw(k) {
      const far = ridge(441, 184, 24, { length: 120 });
      const mid = ridge(442, 214, 11, { length: 150 });
      const ground = ridge(443, (x) => 250 - 8 * Math.exp(-(((x - 470) / 110) ** 2)), 6, { length: 120 });
      const front = ridge(444, 286, 6, { length: 100 });
      // A wall with its top broken away along a jagged line.
      const ruin = (seed: number, x: number, y: number, w: number, h: number, light: number, dark: number) => {
        const d = dice(seed);
        // Row by row the stones have gone, more on one side than on the other.
        const falls = seed % 2 ? 1 : -1;
        let steps = `M${x} ${y + 6}`;
        for (let at = 0; at < w; ) {
          const t = at / w;
          const left = Math.max(0.16, (falls > 0 ? 1 - t : t) * 0.75 + 0.25 + d.in(-0.2, 0.08));
          at = Math.min(w, at + d.in(6, 17));
          steps += `V${(y - Math.round((h * left) / 8) * 8).toFixed(1)}H${(x + at).toFixed(1)}`;
        }
        steps += `V${y + 6}z`;
        return path(steps, '', k.down(y - h, y, [[light], [dark]])) + `<g ${k.clip(`<path d="${steps}"/>`)}>${path(courses(seed, x, y - h, w, h + 6, 8, 0.3), 'l1', 'fill="none" stroke-width=".9" opacity=".5"')}</g>`;
      };
      const d = dice(445);
      let rubble = '';
      for (let i = 0; i < 90; i++) {
        const s = d.in(3, 11);
        const x = d.in(330, 880);
        rubble += path(`M${x.toFixed(1)} ${(on(ground, x) + d.in(0, 13)).toFixed(1)}l${s.toFixed(1)} ${(-s * d.in(-0.2, 0.6)).toFixed(1)} ${(s * 0.25).toFixed(1)} ${(s * 0.7).toFixed(1)} ${(-s).toFixed(1)} ${(s * d.in(0, 0.4)).toFixed(1)}z`, d.pick(['f2', 'f3', 'f1', 'f1']));
      }
      const arch = 'M560 252V160H588V252zM668 252V146H698V252zM560 172C560 124 594 100 629 100C664 100 698 124 698 160L684 164 676 156 668 160C668 136 650 122 629 122C606 122 588 138 588 172z';
      return [
        { s: k.sky(2, 3, 5, 6) + k.glow(629, 190, 290, 0.95) },
        { s: k.beams(629, 200, 380, 23, -98, 98, 0.36), move: 'shine', time: 9 },
        { s: circle(629, 202, 46, 'fg'), move: 'dawn', time: 16 },
        { s: k.puff(446, 460, 72, 150, [4, 'g'], 0.6) + k.puff(447, 800, 92, 140, [4, 'g'], 0.6) + k.puff(448, 250, 56, 170, [3, 6], 0.55) + veil(640, 52, 200, 6, 'fg', 'opacity=".45"'), move: 'drift', time: 30 },
        {
          s:
            k.far(far, 4, 5, 160, 232, false) + k.far(mid, 3, 4, 202, 256) + k.mist(200, 254, 6, 0.4) +
            ruin(1, 386, 250, 86, 78, 3, 2) + ruin(2, 742, 254, 96, 92, 3, 2) + ruin(4, 280, 256, 74, 50, 3, 2) + ruin(5, 838, 256, 70, 60, 2, 1) + ruin(7, 150, 256, 90, 58, 3, 2) +
            // What is left of the great gate.
            path(arch, '', k.down(100, 252, [[3], [2, 1, 0.5], [1]])) + `<g ${k.clip(`<path d="${arch}"/>`)}>${path(courses(3, 556, 98, 146, 156, 9, 0.3), 'l0', 'fill="none" stroke-width="1" opacity=".45"')}</g>` + path('M588 172C588 138 606 122 629 122C650 122 668 136 668 160', 'l6', 'fill="none" stroke-width="1.6" opacity=".8"') + path('M588 172V252M668 160V252', 'l6', 'fill="none" stroke-width="1.4" opacity=".5"') +
            k.far(ground, 2, 1, 236, 296) + rubble +
            // A fallen column.
            path('M716 270L782 256 785 268 720 283z', 'f3') + oval(718, 276.6, 4, 6.8, 'f4') + path('M722 272L783 259.4M724 277L784 263.6', 'l1', 'fill="none" stroke-width="1" opacity=".6"'),
        },
        {
          s:
            // The one who weeps for the city.
            path('M470 262L478 246 500 240 522 244 530 262z', 'f0') +
            put(
              path('M-11 0C-14 -6 -13 -14 -8 -19C-5 -22 0 -22.6 3 -20.6C7 -18 8 -14 8 -10L15 -9C18 -8 19 -5 19 0z', 'f0') + path('M-8 -18C-5 -21.6 -1 -22.4 2 -20.8C-3 -17 -6 -10 -5.4 0H-9C-12 -6 -11.6 -13 -8 -18z', 'f4', 'opacity=".75"') + path('M1 -21C1 -25 4 -27.6 7.4 -27C10.6 -26.4 12 -23.4 11 -20.6L8.6 -17.6 3.4 -18z', 'f0') + path('M-.6 -18.6C-1.4 -24 2 -29 7 -28.4C9.4 -28 11 -26.6 11.6 -24.6C8 -25 5.4 -22.6 5 -18z', 'f3') + path('M2 -14L11 -16.4 11.4 -19.6 14 -19 13 -13.4 4 -10z', 'f0'),
              498, 244, 1.5,
            ),
        },
        { s: path(bird(560, 74, 9) + bird(582, 64, 7) + bird(706, 82, 8) + bird(724, 74, 6), 'f1'), move: 'glide', time: 17 },
        {
          s:
            // A small plant between the stones.
            path('M758 262C757 252 760 246 758 238', 'l1', 'fill="none" stroke-width="1.6"') + path(leaf(758, 252, 11, 206, 0.34) + leaf(759, 246, 12, -30, 0.34) + leaf(758, 239, 9, -80, 0.34), 'fg') +
            k.far(front, 0, 0, 278, 300) + path(stones(449, front, 34, 11), 'f0') + path(grass(450, front, 90, 13), 'f0'),
        },
      ];
    },
  },
  {
    text: 'Der Strom aus dem Tempel',
    ref: 'Hesekiel 47',
    tile: [494, 78, 212],
    draw(k) {
      const far = ridge(461, 184, 26, { length: 110 });
      const mid = ridge(462, (x) => 206 - 42 * Math.exp(-(((x - 600) / 130) ** 2)), 5, { length: 150 });
      const bank: [number, number, number][] = [[600, 164, 2.4], [604, 176, 4], [596, 190, 8], [604, 206, 15], [598, 224, 28], [606, 246, 50], [600, 272, 84], [600, 304, 128]];
      const river = soft(bank.map(([x, y, w]) => [x - w, y] as P)) + soft(bank.slice().reverse().map(([x, y, w]) => [x + w, y] as P)).replace('M', 'L') + 'z';
      const edge = (side: number) => soft(bank.map(([x, y, w]) => [x + side * w, y] as P));
      const d = dice(463);
      // Trees on both banks, bearing every month.
      const trees: [number, number, number][] = [];
      for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const y = 178 + t ** 1.5 * 92;
        const w = 9 + t ** 1.8 * 104;
        trees.push([600 + side * (w + 7 + t * 26 + d.in(0, 5)), y, 17 + t ** 1.25 * 62]);
      }
      trees.sort((a, b) => a[1] - b[1]);
      const fruit = (x: number, y: number, h: number, i: number) => {
        const e = dice(470 + i);
        return path(Array.from({ length: 9 }, () => dot(x + e.in(-0.32, 0.32) * h, y - h * e.in(0.66, 0.96), h * 0.024)).join(''), 'fg');
      };
      const fish = (x: number, y: number, s: number, turn: number) => put(path('M-7 0C-4 -3.8 2.4 -3.8 6.4 0C2.4 3.4 -4 3.4 -7 0zM-6 0L-10.6 -3.8C-9.8 -1.2 -9.8 1.2 -10.6 3.8z', 'fg') + circle(3.4, -0.8, 0.7, 'f1'), x, y, s, { turn });
      return [
        { s: k.sky(2, 3, 5, 6) + k.glow(600, 126, 280, 0.95) + veil(420, 66, 210, 7, 'fg', 'opacity=".35"') + veil(790, 84, 180, 6, 'fg', 'opacity=".35"') + veil(190, 90, 200, 6, 'f6', 'opacity=".4"') },
        { s: k.beams(600, 128, 350, 21, -110, 110, 0.36), move: 'shine', time: 8 },
        { s: k.puff(464, 290, 70, 150, [4, 'g'], 0.55) + k.puff(465, 836, 58, 130, [4, 'g'], 0.55), move: 'drift', time: 28 },
        {
          s:
            k.far(far, 4, 5, 160, 226, false) + k.far(mid, 4, 2, 160, 280) + k.mist(180, 236, 6, 0.3) +
            // The house, with water from under the threshold.
            k.glow(600, 136, 60, 0.9) + box(552, 132, 96, 34, 'f5') + path(teeth(552, 132, 96, 3.4), 'f5') + box(572, 108, 56, 58, 'f6') + path(teeth(570, 108, 60, 3.6), 'fg') + box(568, 118, 64, 2, 'f4') + path(courses(1, 572, 120, 56, 46, 7, 0.4), 'l5', 'fill="none" stroke-width=".7"') + box(579, 124, 5, 42, 'fg') + box(616, 124, 5, 42, 'fg') + path('M590 166v-26a10 10.5 0 0 1 20 0v26z', 'f3') + path('M593 166v-25a7 7.5 0 0 1 14 0v25z', 'fg') + [558, 636].map((x) => path(`M${x} 154v-9a2.8 3 0 0 1 5.6 0v9z`, 'f3')).join('') +
            path(river, '', k.down(164, 300, [['g'], [6, 1, 0.3], [4, 1, 0.65], [1]])) + path(edge(-1), 'lg', 'fill="none" stroke-width="1.6" opacity=".6"') + path(edge(1), 'lg', 'fill="none" stroke-width="1.6" opacity=".6"'),
        },
        { s: path(glitter(466, 178, 292, 60, { x: 600, spread: 74 }), 'fg', 'opacity=".85"'), move: 'flow', time: 5 },
        { s: fish(570, 252, 1.25, -28) + fish(640, 262, 1.4, 24) + fish(606, 238, 0.95, -20) + path('M560 260q10 -4 20 0M630 270q12 -4 22 0M598 243q8 -3 15 0', 'lg', 'fill="none" stroke-width="1.2" opacity=".8"'), move: 'leap', time: 6 },
        {
          s:
            trees.map(([x, y, h], i) => tree(480 + i, x, y, h, i % 2 ? 'f1' : 'f0', { lit: 'f3', lean: x < 600 ? 0.05 : -0.05 }) + fruit(x, y, h, i)).join('') +
            // A fisherman spreads his net.
            put(elder('f0', 'f4', { arm: 'out' }), 496, 274, 2.9) + path('M511 252C522 250 530 258 534 270C526 274 516 274 510 268zM514 252L522 273M520 254L530 271M511 258L531 263M511 264L533 268', 'lg', 'fill="none" stroke-width=".9"') + put(person('f0', { veil: true }), 716, 270, 2.4) + put(person('f0'), 736, 272, 2.6),
        },
        { s: path(bird(474, 116, 9) + bird(494, 106, 7) + bird(714, 112, 8), 'f1'), move: 'glide', time: 16 },
        { s: path('M-4 302V274C120 262 260 268 380 272S456 286 470 302zM730 302C744 284 770 276 820 272S880 272 904 270V302z', 'f0') + path(grass(467, [[0, 272], [380, 274], [450, 290], [470, 300]], 110, 14, 0, 460), 'f0') + path(grass(468, [[730, 300], [770, 280], [900, 272]], 50, 14, 740, 900), 'f0') + box(-2, 270, 904, 34, '', k.down(270, 300, [[0, 0], [0]])) },
      ];
    },
  },
  {
    text: 'Daniel bei den Löwen',
    ref: 'Daniel 6',
    tile: [496, 74, 212],
    draw(k) {
      const d = dice(481);
      // The rock of the den, in layers from the back to the front.
      const rock = (seed: number, y: number, depth: number, amp: number, step: number) => {
        const e = dice(seed);
        const pts: P[] = [[-4, -4]];
        for (let x = -4; x <= 906; x += step) {
          const open = Math.exp(-(((x - 600) / 74) ** 2));
          pts.push([x + e.in(-6, 6), y - open * depth + e.in(-amp, amp)]);
        }
        pts.push([906, -4]);
        return line(pts) + 'z';
      };
      const wallLeft = 'M-4 -4H470L452 40 462 84 436 122 448 168 418 206 430 250 400 302H-4z';
      const wallRight = 'M904 -4H742L756 36 744 78 770 120 758 164 786 204 776 252 806 302H904z';
      const cracks = Array.from({ length: 40 }, () => {
        const left = d.next() < 0.68;
        const x = left ? d.in(10, 420) : d.in(790, 890);
        const y = d.in(10, 240);
        return `M${x.toFixed(1)} ${y.toFixed(1)}l${d.in(-14, 14).toFixed(1)} ${d.in(12, 30).toFixed(1)} ${d.in(-14, 14).toFixed(1)} ${d.in(10, 26).toFixed(1)}`;
      }).join('');
      const facets = Array.from({ length: 34 }, () => {
        const left = d.next() < 0.7;
        const x = left ? d.in(0, 420) : d.in(780, 880);
        const y = d.in(0, 250);
        const s = d.in(18, 56);
        return `M${x.toFixed(1)} ${y.toFixed(1)}l${s.toFixed(1)} ${(s * d.in(-0.3, 0.3)).toFixed(1)} ${(-s * d.in(0.1, 0.5)).toFixed(1)} ${(s * d.in(0.5, 1)).toFixed(1)} ${(-s * 0.7).toFixed(1)} ${(-s * 0.2).toFixed(1)}z`;
      }).join('');
      let dust = '';
      for (let i = 0; i < 46; i++) {
        const t = d.next();
        dust += dot(600 + d.in(-1, 1) * (26 + t * 66), 24 + t * 210, d.in(0.5, 1.5));
      }
      return [
        { s: box(0, 0, 900, 300, '', k.down(0, 300, [[2], [1, 1, 0.5], [1]])) + k.glow(600, 60, 240, 0.4, 4) + path(facets, 'f3', 'opacity=".22"') },
        // Above, the stone is not yet over the mouth of the den.
        { s: path(rock(482, 74, 60, 9, 26), 'f1') + path('M546 -4L556 14 578 22 604 25 630 20 648 10 654 -4z', '', k.down(-4, 25, [[5], ['g']])) + [[570, 0], [588, 3], [606, 1], [624, 3]].map(([x, y]) => circle(x, y, 0.01, 'fg')).join('') },
        { s: path('M562 14L496 262H704L640 14z', '', k.down(10, 264, [['g', 0.75], ['g', 0.34, 0.5], ['g', 0.1]])) + path('M584 16L560 262H648L620 16z', '', k.down(10, 264, [['g', 0.5], ['g', 0.22, 0.5], ['g', 0.05]])) + `<g transform="translate(600 260) scale(1 .17)">${k.glow(0, 0, 150, 0.9)}</g>`, move: 'shine', time: 7 },
        { s: path(dust, 'fg', 'opacity=".7"'), move: 'rise', time: 13 },
        {
          s:
            path('M-4 302V250C140 238 300 246 420 252S560 250 640 252 800 246 904 252V302z', '', k.down(244, 300, [[2, 0.9], [1], [0]])) + `<g transform="translate(600 262) scale(1 .15)">${k.glow(0, 0, 130, 0.7)}</g>` +
            [[492, 262, 14], [716, 264, 16], [540, 274, 9], [668, 278, 10]].map(([x, y, w]) => path(`M${x - w} ${y}q${w * 0.2} ${-w * 0.7} ${w} ${-w * 0.7}t${w} ${w * 0.7}z`, 'f1')).join('') +
            // Bones of others, and straw.
            path('M556 278l16 -3M562 281l14 1M650 270l12 4', 'l5', 'fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7"') +
            put(sitting('f3', 'f2', 'f4'), 488, 262, 1.5) + put(lying('f2', 'f1', 'f3'), 446, 252, 1.25) + put(lying('f4', 'f2', 'f5'), 676, 270, 1.42, { flip: true }) + put(sitting('f2', 'f1', 'f3'), 738, 256, 1.45, { flip: true }) + put(lying('f3', 'f1', 'f4'), 548, 281, 1.36),
        },
        {
          s:
            // Daniel stands in the light, his hands lifted.
            put(
              path('M-9 0C-9.4 -12 -9 -24 -6.4 -33C-5 -37 -3 -38.4 0 -38.4C3 -38.4 5 -37 6.4 -33C9 -24 9.4 -12 9 0C4 1.6 -4 1.6 -9 0z', 'f5') + path('M2 -38C5 -37 6 -35 7 -31C9.2 -22 9.4 -11 9 0L4 1C5 -12 4.6 -26 2 -38z', 'f3') + path('M-4 -34C-5 -22 -5.4 -11 -5 .8M0 -30C-.6 -20 -.6 -10 0 1.2', 'l3', 'fill="none" stroke-width=".9" opacity=".7"') + path('M-8.4 -17C-3 -15.6 3 -15.6 8.6 -17L8.8 -14C3 -12.8 -3 -12.8 -8.6 -14z', 'f2') +
                path('M-6 -34C-11 -37 -14 -43 -15.4 -51L-12.4 -52C-10 -45 -7 -41 -2 -38zM6 -34C11 -37 14 -43 15.4 -51L12.4 -52C10 -45 7 -41 2 -38z', 'f5') + circle(-14.2, -53, 1.9, 'f4') + circle(14.2, -53, 1.9, 'f4') +
                path('M-4.6 -44C-5 -49 -2.6 -51.6 .2 -51.6C3 -51.6 5 -49 4.6 -44.6C4 -40.6 2 -38 0 -36.4C-2 -38 -4.2 -40.6 -4.6 -44z', 'f4') + path('M-4.8 -43C-6 -49.4 -3 -53 .2 -53C3.6 -53 6 -49.4 4.8 -43.4C4.4 -46 3.2 -47.4 0 -47.6C-3 -47.4 -4.4 -46 -4.8 -43z', 'f1') + path('M-3.6 -42.4C-2 -41.4 2 -41.4 3.6 -42.4C3.4 -39 1.6 -36.6 0 -35C-1.6 -36.6 -3.4 -39 -3.6 -42.4z', 'f1'),
              600, 262, 1.32,
            ),
        },
        { s: path(wallLeft, '', k.down(180, 470, [[0], [1]], true)) + path(wallRight, '', k.down(740, 880, [[1], [0]], true)) + path('M470 -4L452 40 462 84 436 122 448 168 418 206 430 250 400 302 392 302 420 250 408 206 438 168 426 122 452 84 442 40 460 -4z', 'f3', 'opacity=".5"') + path('M742 -4L756 36 744 78 770 120 758 164 786 204 776 252 806 302 814 302 786 252 796 204 768 164 780 120 754 78 766 36 752 -4z', 'f3', 'opacity=".35"') + path(cracks, 'l0', 'fill="none" stroke-width="1.6" opacity=".55"') + box(-2, 262, 904, 42, '', k.down(262, 300, [[0, 0], [0]])) },
      ];
    },
  },
  {
    text: 'Die Mauer wird wieder gebaut',
    ref: 'Nehemia 4',
    tile: [494, 66, 212],
    draw(k) {
      const far = ridge(501, 178, 26, { length: 120 });
      const mid = ridge(502, 204, 11, { length: 150 });
      const ground = ridge(503, 258, 4, { length: 160 });
      const front = ridge(504, 288, 5, { length: 110 });
      const d = dice(505);
      // The wall in steps, as high as each group has come so far.
      const parts: [number, number, number][] = [[-10, 74, 62], [64, 78, 74], [142, 66, 66], [208, 72, 80], [280, 70, 70], [350, 62, 84], [412, 58, 66], [470, 52, 48], [522, 40, 32], [562, 46, 20], [608, 40, 32], [648, 52, 54], [700, 60, 78], [760, 60, 66], [820, 90, 82]];
      const wall = parts.map(([x, w, h], i) => box(x, 262 - h, w + 0.4, h, '', k.down(262 - h, 262, [[4], [2]])) + box(x, 262 - h, w, 2.6, 'f6', 'opacity=".75"') + path(courses(i + 1, x, 265 - h, w, h - 4, 8.6, 0.28), 'l1', 'fill="none" stroke-width=".9" opacity=".5"') + (h > 74 ? path(teeth(x, 262 - h, w, 6), 'f4') : '')).join('');
      let blocks = '';
      for (let i = 0; i < 22; i++) {
        const s = d.in(7, 12);
        blocks += box(d.in(520, 690), 268 + d.in(-3, 7), s, s * 0.6, d.pick(['f3', 'f4', 'f2']));
      }
      const scaffold = (x: number, y: number, w: number, h: number) =>
        path(`M${x} ${y}V${y - h}M${x + w} ${y}V${y - h}M${x + w / 2} ${y}V${y - h}`, 'l0', 'fill="none" stroke-width="2.2"') + path(`M${x - 5} ${y - h * 0.5}H${x + w + 5}M${x - 5} ${y - h + 2}H${x + w + 5}`, 'l0', 'fill="none" stroke-width="2.6"') + path(`M${x} ${y}L${x + w / 2} ${y - h * 0.5}L${x + w} ${y}M${x} ${y - h * 0.5}L${x + w / 2} ${y - h}L${x + w} ${y - h * 0.5}`, 'l0', 'fill="none" stroke-width="1.1"');
      const torches: [number, number, number][] = [[500, 214, 1.1], [674, 208, 1.1], [606, 262, 1.2], [376, 178, 1], [728, 184, 1], [240, 182, 1], [100, 188, 1], [850, 180, 1]];
      const worker = (x: number, y: number, s: number, o: Parameters<typeof person>[1] = {}, flip = false) => put(person('f0', o), x, y, s, { flip });
      const sword = (x: number, y: number, s: number) => path(`M${x} ${y}l${2.2 * s} ${8 * s}l${1.1 * s} ${-0.3 * s}l${-2.2 * s} ${-8 * s}z`, 'fg');
      return [
        { s: k.sky(0, 1, 3, 5) + stars(506, 220, 170)[0] + k.glow(610, 208, 260, 0.6) + k.glow(790, 58, 70, 0.4) + moon(790, 58, 20) },
        { s: stars(506, 220, 170)[1] + bright(560, 44, 8) + bright(700, 86, 6), move: 'twinkle', time: 5.5 },
        { s: stars(506, 220, 170)[2] + bright(470, 78, 7), move: 'twinkle', time: 7, wait: 3 },
        {
          s:
            k.far(far, 3, 4, 154, 224, false) + k.far(mid, 2, 3, 194, 250) + k.mist(186, 250, 5, 0.4) +
            // The rebuilt temple and the houses behind the wall.
            houses(507, mid.map(([x, y]) => [x, y + 14] as P), 380, 830, 2, 16, ['f3', 'f2', 'f0'], 0.5) + box(574, 156, 62, 60, 'f4') + box(616, 156, 20, 60, 'f3') + path(teeth(571, 156, 68, 4.4), 'f4') + path('M590 216v-26a9 9.6 0 0 1 18 0v26z', 'fg') + box(576, 166, 40, 1.8, 'f3') +
            k.far(ground, 1, 0, 250, 296) + wall + blocks + scaffold(486, 262, 46, 60) + scaffold(646, 262, 46, 62),
        },
        {
          s:
            torches.map(([x, y, s]) => path(`M${x - 0.9 * s} ${y + 13 * s}L${x - 1.4 * s} ${y - 1}h${2.8 * s}L${x + 0.9 * s} ${y + 13 * s}z`, 'f0')).join('') +
            // Building with one hand, the weapon in the other.
            worker(500, 203, 2.5, { arms: 'up' }) + worker(520, 203, 2.4, { load: true }) + worker(664, 201, 2.4, { arms: 'out' }, true) + worker(682, 201, 2.5, { arms: 'up' }) + worker(494, 233, 2.3, { arms: 'out' }) + worker(676, 232, 2.3, { load: true }, true) + sword(667, 184, 1.3) + sword(505, 186, 1.3) +
            worker(560, 266, 2.8, { arms: 'out' }) + box(570, 246, 13, 8, 'f5') + worker(598, 240, 2.4, { arms: 'out' }) + worker(588, 268, 2.8, { load: true }) + worker(636, 268, 2.9, { arms: 'out' }, true) + box(614, 250, 14, 8, 'f5') + worker(708, 270, 2.8, { staff: true }) + worker(462, 270, 2.8, { staff: true }) + worker(438, 271, 2.7) + worker(744, 272, 2.7, { veil: true }) + sword(441, 250, 1.4) +
            // One blows the trumpet.
            worker(376, 178, 2.4) + path('M377.6 158C382 159 385 157 387 152L390.4 153.4C388 160 383 163 378 161z', 'fg') + worker(318, 192, 2.2, { staff: true }) + worker(252, 182, 2.2, { staff: true }) + worker(114, 188, 2.2, { staff: true }) + worker(738, 184, 2.2, { staff: true }) + worker(838, 180, 2.2, { staff: true }, true),
        },
        { s: torches.map(([x, y, s]) => k.glow(x, y - 7 * s, 26 * s, 0.75) + put(flame('fg', 'f5'), x, y, 1.15 * s)).join(''), move: 'flicker', at: [600, 230], time: 2.4 },
        { s: k.far(front, 0, 0, 280, 300) + path(stones(508, front, 36, 11), 'f0') + path(grass(509, front, 90, 12), 'f0') + box(-2, 270, 904, 34, '', k.down(270, 300, [[0, 0], [0]])) },
      ];
    },
  },
  {
    text: 'Die neue Stadt',
    ref: 'Offenbarung 21',
    tile: [494, 44, 212],
    draw(k) {
      const far = ridge(521, (x) => 210 - 24 * Math.exp(-(((x - 600) / 210) ** 2)), 12, { length: 130 });
      const bank: [number, number, number][] = [[600, 208, 5], [602, 218, 9], [596, 230, 17], [606, 246, 32], [596, 266, 58], [604, 304, 104]];
      const river = soft(bank.map(([x, y, w]) => [x - w, y] as P)) + soft(bank.slice().reverse().map(([x, y, w]) => [x + w, y] as P)).replace('M', 'L') + 'z';
      // Clear as crystal: every tower a cut stone with a bright, a middle and a deep face.
      const spire = (x: number, y: number, w: number, h: number, c: [number, number]) => {
        const [l, r, m, n] = [x - w / 2, x + w / 2, x - w * 0.16, x + w * 0.2];
        const tip = y - h - w * 0.95;
        const flip = x < 600 ? 1 : -1;
        const X = (v: number) => (x + (v - x) * flip).toFixed(1);
        return (
          path(`M${X(l)} ${y}V${y - h}L${X(m)} ${tip}V${y}z`, '', k.down(tip, y, [['g'], [c[0]]])) + path(`M${X(m)} ${y}V${tip}L${X(n)} ${y - h + w * 0.1}V${y}z`, '', k.down(tip, y, [[6], [c[1]]])) + path(`M${X(n)} ${y}V${y - h + w * 0.1}L${X(m)} ${tip}L${X(r)} ${y - h - w * 0.1}V${y}z`, '', k.down(tip, y, [[c[1]], [c[1] - 1]])) +
          path(`M${X(m)} ${tip}V${y}M${X(l)} ${y - h * 0.62}L${X(m)} ${y - h * 0.8}L${X(n)} ${y - h * 0.55}L${X(r)} ${y - h * 0.68}M${X(l)} ${y - h * 0.24}L${X(m)} ${y - h * 0.36}L${X(n)} ${y - h * 0.18}`, 'lg', 'fill="none" stroke-width=".8" opacity=".65"')
        );
      };
      const gate = (x: number, y: number, w: number) => path(`M${x - w * 0.7} ${y}v${-w * 1.1}a${w * 0.7} ${w * 0.74} 0 0 1 ${w * 1.4} 0v${w * 1.1}z`, 'f4') + path(`M${x - w * 0.5} ${y}v${-w * 1.05}a${w * 0.5} ${w * 0.54} 0 0 1 ${w} 0v${w * 1.05}z`, 'fg') + circle(x, y - w * 2.06, w * 0.17, 'fg');
      // The foundations of the wall, set with stones.
      const jewels = Array.from({ length: 12 }, (_, i) => box(448 + i * 25.6, 207, 24, 5, ['f3', 'f5', 'f4', 'f6'][i % 4]) + path(`M${456 + i * 25.6} 209.5l3.6 -1.8 3.6 1.8 -3.6 1.8z`, 'fg')).join('');
      const life = (x: number, y: number, h: number, i: number) => {
        const e = dice(540 + i);
        return tree(530 + i, x, y, h, 'f1', { lit: 'f4', lean: x < 600 ? 0.04 : -0.04 }) + path(Array.from({ length: 12 }, () => dot(x + e.in(-0.33, 0.33) * h, y - h * e.in(0.64, 0.97), h * 0.026)).join(''), 'fg');
      };
      const pilgrims = Array.from({ length: 26 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const t = (i + 1) / 27;
        return put(person('f0', { veil: i % 3 === 0, arms: i % 7 === 2 ? 'up' : '', staff: i % 5 === 1 }), 600 + side * (28 + t ** 1.6 * 150), 222 + t ** 1.4 * 50, 0.75 + t * 1.5, { flip: side > 0 });
      }).join('');
      return [
        { s: k.sky(3, 4, 5, 6) + k.glow(600, 116, 310, 1) },
        { s: k.beams(600, 120, 420, 29, -180, 180, 0.4), move: 'shine', time: 9 },
        { s: k.puff(522, 400, 66, 160, [5, 'g'], 0.75) + k.puff(523, 806, 74, 160, [5, 'g'], 0.75) + k.puff(524, 210, 96, 180, [4, 6], 0.65) + k.puff(525, 70, 56, 130, [4, 6], 0.6), move: 'drift', time: 32 },
        {
          s:
            k.far(far, 4, 3, 182, 250) + k.mist(176, 236, 'g', 0.4) +
            [[474, 13, 44], [726, 14, 48], [490, 17, 66], [710, 16, 60], [508, 18, 58], [692, 19, 74], [524, 22, 94], [674, 20, 88], [545, 20, 78], [654, 23, 108], [562, 26, 120], [634, 20, 92], [458, 11, 28], [742, 11, 30], [582, 22, 104], [618, 24, 118]].map(([x, w, h], i) => spire(x, 202, w, h, i % 3 ? [6, 5] : [5, 4])).join('') + k.glow(600, 96, 70, 0.8) + spire(600, 202, 34, 140, [6, 5]) +
            // The wall, great and high, with gates that are never shut.
            box(446, 176, 308, 32, '', k.down(174, 208, [[6], [5]])) + path(teeth(446, 176, 308, 4), 'f6') + box(446, 176, 308, 2, 'fg') + path(courses(4, 446, 180, 308, 27, 6.4, 0.3), 'l4', 'fill="none" stroke-width=".7" opacity=".7"') + jewels +
            gate(500, 208, 12) + gate(600, 210, 17) + gate(700, 208, 12) +
            path('M-4 214C160 206 300 212 440 212H760C820 210 860 212 904 210V302H-4z', '', k.down(208, 300, [[4], [3, 1, 0.2], [1, 1, 0.65], [0]])) + path(river, '', k.down(208, 300, [['g'], [6, 1, 0.4], [4, 1, 0.75], [1]])),
        },
        { s: path(glitter(526, 214, 292, 50, { x: 600, spread: 60 }), 'fg', 'opacity=".9"'), move: 'flow', time: 5 },
        {
          s:
            [[566, 224, 22], [634, 224, 22], [548, 238, 34], [654, 238, 34], [518, 256, 50], [688, 256, 50], [462, 280, 76], [742, 280, 76]].map(([x, y, h], i) => life(x, y, h, i)).join('') + pilgrims +
            tree(550, 330, 268, 54, 'f1', { lit: 'f3' }) + tree(551, 270, 262, 40, 'f1', { lit: 'f3' }) + tree(552, 160, 270, 58, 'f1', { lit: 'f3' }) + tree(553, 850, 268, 56, 'f1', { lit: 'f3' }) + tree(554, 60, 266, 48, 'f1', { lit: 'f3' }),
        },
        { s: path(bird(470, 100, 9) + bird(490, 90, 7) + bird(730, 104, 8) + bird(748, 96, 6), 'f2'), move: 'glide', time: 16 },
        { s: path(grass(555, [[0, 290], [900, 290]], 200, 16), 'f0') + box(-2, 258, 904, 46, '', k.down(258, 300, [[0, 0], [0]])) },
      ];
    },
  },
];

export default scenes;
