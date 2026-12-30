// Renders the icons from scripts/icons/*.svg into public/. Needs rsvg-convert (librsvg) and ImageMagick 7.
//
// The app icon has the colour its owner chose. So that the Worker does not have to draw pictures, the PNG
// files are written with a table of at most 256 colours, and for each of them it is noted how much of the
// page edge is in it (src/worker/icon-palettes.json). For another colour the Worker only fills in a new table
// (src/worker/icons.ts), the picture itself stays as it is.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { DEFAULT_COLOR, iconShades } from '../src/shared/color.ts';

const root = new URL('../', import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), 'beroea-icons-'));
const source = (name) => readFileSync(`${root}scripts/icons/${name}.svg`, 'utf8');
const paint = (svg, top, side) => svg.replaceAll('{top}', top).replaceAll('{side}', side);
const render = (svg, size, out) => {
  writeFileSync(join(tmp, 'in.svg'), svg);
  execFileSync('rsvg-convert', ['-w', size, '-h', size, join(tmp, 'in.svg'), '-o', out]);
};
/** All pixels as r, g, b, a. */
const pixels = (svg, size) => {
  render(svg, size, join(tmp, 'px.png'));
  return execFileSync('magick', [join(tmp, 'px.png'), '-depth', '8', 'rgba:-'], { maxBuffer: 1 << 26 });
};

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

/** At most 256 groups of similar entries, each described by its mean (k-means, started from the most frequent ones). */
function group(entries) {
  const list = [...entries.values()].sort((a, b) => b.n - a.n);
  let means = list.slice(0, 256).map((e) => [...e.v]);
  const near = (v) => {
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < means.length; i++) {
      let d = 0;
      for (let k = 0; k < 6 && d < least; k++) d += (v[k] - means[i][k]) ** 2;
      if (d < least) [best, least] = [i, d];
    }
    return best;
  };
  if (list.length > 256) {
    for (let round = 0; round < 6; round++) {
      const sums = means.map(() => [0, 0, 0, 0, 0, 0, 0]);
      for (const e of list) {
        const s = sums[near(e.v)];
        for (let k = 0; k < 6; k++) s[k] += e.v[k] * e.n;
        s[6] += e.n;
      }
      means = means.map((m, i) => (sums[i][6] ? sums[i].slice(0, 6).map((x) => x / sums[i][6]) : m));
    }
  }
  for (const e of list) e.index = near(e.v);
  return means.map((m) => m.map(Math.round));
}

const palettes = {};
const main = iconShades(DEFAULT_COLOR);
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

function write(file, svg, size) {
  // Black pages, then white ones on top, then white ones at the side: the difference is their share of a pixel.
  const [none, top, side] = [['#000000', '#000000'], ['#ffffff', '#000000'], ['#000000', '#ffffff']].map((c) => pixels(paint(svg, ...c), size));
  const entries = new Map();
  const keys = [];
  for (let i = 0; i < none.length; i += 4) {
    const v = [none[i], none[i + 1], none[i + 2], top[i] - none[i], side[i] - none[i], none[i + 3]];
    const key = v.join();
    keys.push(key);
    const e = entries.get(key);
    if (e) e.n++;
    else entries.set(key, { v, n: 1 });
  }
  const table = group(entries);
  // Transparent entries first: the chunk with the transparency ends with the last of them.
  const order = table.map((_, i) => i).sort((a, b) => table[a][5] - table[b][5]);
  const place = [];
  order.forEach((from, to) => (place[from] = to));
  const sorted = order.map((i) => table[i]);

  const rows = Buffer.alloc(size * (size + 1));
  keys.forEach((k, i) => (rows[Math.floor(i / size) * (size + 1) + 1 + (i % size)] = place[entries.get(k).index]));
  const [a, b] = [hex(main.top), hex(main.side)];
  const colors = Buffer.from(sorted.flatMap((e) => [0, 1, 2].map((k) => Math.max(0, Math.min(255, Math.round(e[k] + (e[3] * a[k] + e[4] * b[k]) / 255))))));
  const clear = sorted.filter((e) => e[5] < 255).map((e) => e[5]);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 3, 0, 0, 0], 8);
  writeFileSync(
    `${root}public/${file}`,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', head),
      // Always directly after the head, where the Worker looks for it.
      chunk('PLTE', colors),
      ...(clear.length ? [chunk('tRNS', Buffer.from(clear))] : []),
      chunk('IDAT', deflateSync(rows, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
  palettes[file] = sorted.map((e) => e.slice(0, 5));
  console.log(`${file}: ${entries.size} colours, ${sorted.length} in the table`);
}

try {
  const icon = source('icon');
  const full = source('full');
  writeFileSync(`${root}public/icon.svg`, paint(icon, main.top, main.side));
  write('icon-192.png', icon, 192);
  write('icon-512.png', icon, 512);
  write('icon-maskable-512.png', full.replace('{scale}', '.86'), 512);
  // iOS cuts less away than Android, so the book may be larger there.
  write('apple-touch-icon.png', full.replace('{scale}', '1.04'), 180);
  writeFileSync(`${root}src/worker/icon-palettes.json`, JSON.stringify(palettes));

  render(source('badge'), 96, `${root}public/badge.png`);
  // favicon.ico: classic BMP entries for 16/32/48 (read by every client, e.g. KeePassXC).
  const small = paint(source('small'), main.top, main.side);
  for (const s of [16, 32]) render(small, s, join(tmp, `${s}.png`));
  render(paint(icon, main.top, main.side), 48, join(tmp, '48.png'));
  execFileSync('magick', [...['16', '32', '48'].map((s) => join(tmp, `${s}.png`)), '-define', 'icon:format=bmp', `${root}public/favicon.ico`]);
  console.log('Icons written to public/');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
