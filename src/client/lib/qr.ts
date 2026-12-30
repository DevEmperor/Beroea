/**
 * QR codes for links (ISO/IEC 18004): bytes only, error correction M, sizes 1 to 6. That holds up to 106
 * characters, a link to a group has about 40.
 */

/** Codewords of a size in all, how many of them correct errors in each block, and the number of blocks. */
const SIZES = [
  [26, 10, 1],
  [44, 16, 1],
  [70, 26, 1],
  [100, 18, 2],
  [134, 24, 2],
  [172, 16, 4],
];

/** Multiplication in the field with 256 elements that the correction codewords are calculated in. */
function times(a: number, b: number): number {
  let r = 0;
  for (let i = 7; i >= 0; i--) {
    r = (r << 1) ^ ((r >> 7) * 0x11d);
    r ^= ((b >> i) & 1) * a;
  }
  return r;
}

/** Reed-Solomon: the remainder after dividing by the generator of this degree. */
function correction(data: number[], degree: number): number[] {
  const divisor = Array<number>(degree).fill(0);
  divisor[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) divisor[j] = times(divisor[j], root) ^ (divisor[j + 1] ?? 0);
    root = times(root, 2);
  }
  const rest = Array<number>(degree).fill(0);
  for (const b of data) {
    const factor = b ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((d, i) => (rest[i] ^= times(d, factor)));
  }
  return rest;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** How hard a pattern is to read: long lines, blocks, what looks like a corner mark, too much of one colour. */
function penalty(m: boolean[][]): number {
  const n = m.length;
  let sum = 0;
  const lines = [...m, ...m.map((_, x) => m.map((row) => row[x]))];
  for (const line of lines) {
    const s = line.map((v) => (v ? '1' : '0')).join('');
    for (const run of s.match(/0{5,}|1{5,}/g) ?? []) sum += run.length - 2;
    for (let i = 0; i + 11 <= n; i++) if (s.startsWith('10111010000', i) || s.startsWith('00001011101', i)) sum += 40;
  }
  for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) sum += 3;
  const dark = m.flat().filter(Boolean).length / (n * n);
  return sum + Math.floor(Math.abs(dark * 20 - 10)) * 10;
}

/** The dark modules, row by row. Throws when the text is too long. */
export function qr(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)];
  const size = SIZES.findIndex(([all, ecc, blocks]) => bytes.length + 2 <= all - ecc * blocks);
  if (size < 0) throw new Error('Too long for a QR code');
  const [all, ecc, blocks] = SIZES[size];
  const room = all - ecc * blocks;

  // Mode (0100), length and the text itself, half a byte out of step. Then filled up.
  const nibbles = [4, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap((b) => [b >> 4, b & 15]), 0];
  const data: number[] = [];
  for (let i = 0; i < nibbles.length; i += 2) data.push((nibbles[i] << 4) | nibbles[i + 1]);
  for (let pad = 0xec; data.length < room; pad ^= 0xec ^ 0x11) data.push(pad);

  // Split into blocks (the last ones may be one longer), corrected one by one and interleaved.
  const short = Math.floor(room / blocks);
  const longFrom = blocks - (room % blocks);
  const parts: number[][] = [];
  for (let i = 0, at = 0; i < blocks; i++) {
    const length = short + (i >= longFrom ? 1 : 0);
    parts.push(data.slice(at, at + length));
    at += length;
  }
  const checks = parts.map((p) => correction(p, ecc));
  const stream: number[] = [];
  for (let i = 0; i <= short; i++) for (const p of parts) if (i < p.length) stream.push(p[i]);
  for (let i = 0; i < ecc; i++) for (const c of checks) stream.push(c[i]);

  const n = 21 + size * 4;
  const m = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const fixed = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    m[y][x] = dark;
    fixed[y][x] = true;
  };
  for (let i = 0; i < n; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  /** Squares inside each other round a centre. */
  const mark = (cx: number, cy: number, r: number, light: number[]) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) set(cx + dx, cy + dy, !light.includes(Math.max(Math.abs(dx), Math.abs(dy))));
  };
  mark(3, 3, 4, [2, 4]);
  mark(n - 4, 3, 4, [2, 4]);
  mark(3, n - 4, 4, [2, 4]);
  if (size > 0) mark(n - 7, n - 7, 2, [1]);

  /** Error correction M and the mask, itself protected against errors, on two places. */
  const format = (mask: number) => {
    let rest = mask;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
    const bits = ((mask << 10) | rest) ^ 0x5412;
    const bit = (i: number) => ((bits >> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, true);
  };
  format(0);

  // The data goes up and down in columns of two, from the right.
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) {
      const up = ((right + 1) & 2) === 0;
      const y = up ? n - 1 - k : k;
      for (const x of [right, right - 1]) {
        if (fixed[y][x]) continue;
        m[y][x] = ((stream[i >> 3] ?? 0) >> (7 - (i & 7))) & 1 ? true : false;
        i++;
      }
    }
  }

  const masked = (mask: number) => {
    format(mask);
    return m.map((row, y) => row.map((v, x) => (fixed[y][x] ? v : v !== MASKS[mask](x, y))));
  };
  let best = masked(0);
  let least = penalty(best);
  for (let mask = 1; mask < 8; mask++) {
    const next = masked(mask);
    const p = penalty(next);
    if (p < least) [best, least] = [next, p];
  }
  return best;
}

/** The dark modules as one path, in units of a module. Neighbours in a row become one piece. */
export function qrPath(text: string): { path: string; size: number } {
  const m = qr(text);
  let path = '';
  m.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      const from = x;
      while (row[x + 1]) x++;
      path += `M${from} ${y}h${x - from + 1}v1h${from - x - 1}z`;
    }
  });
  return { path, size: m.length };
}
