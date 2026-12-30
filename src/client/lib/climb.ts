// The way up the mountain on "Gruppe": where it runs, where its 15 stations lie, and who stands where.
// Only numbers, no drawing: the picture (scenes/mountain.ts) and the faces both use them.

export type Point = [x: number, y: number];

/** The bends, as parts of the width and of the height between foot (0) and summit (1). */
const TALL: Point[] = [[0.05, 0], [0.3, 0.012], [0.62, 0.03], [0.87, 0.09], [0.9, 0.2], [0.7, 0.275], [0.4, 0.315], [0.15, 0.39], [0.17, 0.51], [0.4, 0.575], [0.67, 0.625], [0.83, 0.7], [0.72, 0.79], [0.55, 0.845], [0.56, 0.925], [0.62, 1]];
const WIDE: Point[] = [[0.03, 0.02], [0.18, 0], [0.38, 0.03], [0.6, 0.05], [0.82, 0.09], [0.94, 0.2], [0.86, 0.32], [0.68, 0.37], [0.53, 0.43], [0.5, 0.55], [0.62, 0.62], [0.78, 0.66], [0.85, 0.75], [0.77, 0.84], [0.68, 0.9], [0.72, 1]];

export interface Way {
  w: number;
  h: number;
  wide: boolean;
  /** Many points along it, from the foot to the summit. */
  pts: Point[];
  /** 0 is the foot, 15 the summit. Evenly spread over its length. */
  stations: Point[];
}

/** `head`: how much of the height the words at the top need. */
export function wayUp(w: number, h: number, head: number, wide: boolean): Way {
  const top = head + (wide ? 104 : 88);
  const foot = h - (wide ? 40 : 46);
  const bends = (wide ? WIDE : TALL).map(([x, y]): Point => [x * w, foot - y * (foot - top)]);
  // A smooth curve through all bends (Catmull-Rom).
  const pts: Point[] = [];
  for (let i = 0; i < bends.length - 1; i++) {
    const [a, b, c, d] = [bends[i - 1] ?? bends[i], bends[i], bends[i + 1], bends[i + 2] ?? bends[i + 1]];
    for (let s = 0; s < 14; s++) {
      const t = s / 14;
      const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      pts.push([at(0), at(1)]);
    }
  }
  pts.push(bends[bends.length - 1]);
  const far = [0];
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const stations = Array.from({ length: 16 }, (_, n): Point => {
    const goal = (far[far.length - 1] * n) / 15;
    const i = Math.max(1, far.findIndex((f) => f >= goal - 0.001));
    const t = (goal - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  });
  return { w, h, wide, pts, stations };
}

export interface Climber {
  id: string;
  /** What stands next to the face. */
  label: string;
  /** Readings of the month, 0–15. */
  n: number;
  /** Is reading right now. */
  live?: boolean;
}
export interface Place {
  /** From the station to the middle of the face. */
  dx: number;
  /** Which of those at this station it is, for the order on top of each other. */
  i: number;
  hidden: boolean;
}
export interface Label {
  key: string;
  text: string;
  /** Where it begins, or with `ends` where it ends: the width of a text is only estimated here. */
  x: number;
  y: number;
  ends: boolean;
}
type Box = [x1: number, y1: number, x2: number, y2: number];

/** From the station up to the middle of the face above it. */
export const lift = (size: number) => size / 2 + 11;
/** How many faces of one station are shown before the rest is only a number. */
const SHOWN = 3;

/** Puts those at the same station next to each other and finds room for the names. The first one is the person themself. */
export function arrange(way: Way, people: Climber[], size: number, today: number, head: number, chars: (text: string) => number) {
  const places = new Map<string, Place>();
  const more: { x: number; y: number; n: number; station: number }[] = [];
  const labels: Label[] = [];
  const taken: Box[] = [];
  const step = size * 0.76;
  const groups = Array.from({ length: 16 }, (_, n) => people.filter((p) => p.n === n));
  const spots = groups.flatMap((all, n) => {
    if (!all.length) return [];
    const [x, y] = way.stations[n];
    const slots = all.length > SHOWN + 1 ? SHOWN + 1 : all.length;
    const half = ((slots - 1) * step + size) / 2;
    // Stays inside the picture near its edges.
    const cx = Math.min(way.w - half - 8, Math.max(half + 8, x));
    all.forEach((p, i) => places.set(p.id, { dx: cx - half + size / 2 + Math.min(i, slots - 1) * step - x, i, hidden: all.length > SHOWN + 1 && i >= SHOWN }));
    if (all.length > SHOWN + 1) more.push({ x: cx - half + size / 2 + SHOWN * step, y: y - lift(size), n: all.length - SHOWN, station: n });
    // Room for the ring round someone who is reading.
    const ring = all.some((p) => p.live) ? 7 : 0;
    const box: Box = [cx - half - ring, y - lift(size) - size / 2 - ring, cx + half + ring, y - lift(size) + size / 2];
    taken.push(box);
    return [{ all, box, own: all.includes(people[0]) }];
  });
  if (today) taken.push([way.stations[today][0] - 13, way.stations[today][1] + 4, way.stations[today][0] + 13, way.stations[today][1] + 40]);
  const free = (b: Box) => b[0] >= 8 && b[2] <= way.w - 8 && b[1] >= head && !taken.some((t) => b[0] < t[2] + 3 && b[2] > t[0] - 3 && b[1] < t[3] + 1 && b[3] > t[1] - 1);
  for (const { all, box } of spots.sort((a, b) => Number(b.own) - Number(a.own))) {
    const names = all.map((p) => p.label);
    const texts = all.length === 1 ? names : all.length === 2 ? [names.join(' und '), names[0]] : [`${names[0]} und ${all.length - 1} weitere`, names[0]];
    const mid = (box[1] + box[3]) / 2;
    search: for (const text of texts) {
      const w = chars(text);
      for (const [x, y] of [
        [box[2] + 8, mid - 10],
        [box[0] - 8 - w, mid - 10],
        [Math.min(way.w - w - 9, Math.max(9, (box[0] + box[2] - w) / 2)), box[1] - 24],
      ]) {
        const b: Box = [x, y, x + w, y + 20];
        if (!free(b)) continue;
        taken.push(b);
        const ends = x + w <= box[0];
        labels.push({ key: all[0].id, text, x: ends ? x + w : x, y, ends });
        break search;
      }
    }
  }
  return { places, labels, more };
}
