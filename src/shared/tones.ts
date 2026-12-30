// The colours of the drawn pictures: one row of tones from dark to light, made from a person's colour.
// Shadows lean towards blue and lights towards warm, as in nature. That keeps a picture in one colour alive.

type Triple = [number, number, number];

/** sRGB hex to lightness, chroma and hue (OKLCH). */
function toLch(hex: string): Triple {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

/** Back again. What the screen cannot show loses chroma until it can. */
function toHex(L: number, C: number, h: number): string {
  for (let c = C; ; c -= 0.004) {
    const a = Math.max(0, c) * Math.cos((h * Math.PI) / 180);
    const b = Math.max(0, c) * Math.sin((h * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) continue;
    return (
      '#' +
      rgb
        .map((v) => Math.min(1, Math.max(0, v)))
        .map((v) => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0'))
        .join('')
    );
  }
}

/** From `h` the short way round towards `to`, by `part`. */
const lean = (h: number, to: number, part: number) => h + ((((to - h) % 360) + 540) % 360 - 180) * part;

/** Lightness, how much of the colour's strength, and how far the hue leans (negative: to the shadows). */
const ROW: [number, number, number][] = [
  [0.205, 0.5, -0.2],
  [0.285, 0.68, -0.14],
  [0.375, 0.86, -0.08],
  [0.475, 1, 0],
  [0.6, 0.94, 0.22],
  [0.735, 0.74, 0.38],
  [0.86, 0.46, 0.5],
];

/** The tones --t0 (dark) to --t6 (light) and --tg, the light of sun, stars and fire. */
export function toneVars(color: string, dark = false): Record<string, string> {
  const [, chroma, hue] = toLch(color);
  const c = Math.min(chroma, 0.17);
  // Blues become clearer in the light, violets rosier, everything else more golden.
  const light = hue >= 185 && hue < 285 ? 205 : hue >= 285 && hue < 350 ? 20 : 82;
  const out: Record<string, string> = {};
  ROW.forEach(([L, part, way], i) => {
    out[`--t${i}`] = toHex(dark ? L * 0.9 : L, c * part, way < 0 ? lean(hue, 282, -way) : lean(hue, light, way));
  });
  out['--tg'] = toHex(dark ? 0.9 : 0.955, chroma < 0.02 ? 0.02 : 0.062, lean(82, hue, 0.12));
  return out;
}

export const toneStyle = (color: string, dark = false) =>
  Object.entries(toneVars(color, dark))
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
