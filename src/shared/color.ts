export const DEFAULT_COLOR = '#c4252d';
/** Colours to choose from, close to each other in lightness so none shouts. */
export const SWATCHES: [hex: string, name: string][] = [
  ['#c4252d', 'Rot'],
  ['#a34c00', 'Kupfer'],
  ['#846400', 'Gold'],
  ['#2a7a3b', 'Grün'],
  ['#00757d', 'Petrol'],
  ['#2060c9', 'Blau'],
  ['#7a45b5', 'Violett'],
  ['#a82f6b', 'Beere'],
  ['#4d5663', 'Grau'],
];

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const hex = (c: RGB) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

function luminance(c: RGB): number {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(rgb(a)), luminance(rgb(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const mix = (a: string, b: string, t: number): string => {
  const [x, y] = [rgb(a), rgb(b)];
  return hex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as RGB);
};

/** "abc", "#ABC" or "aabbcc" as "#aabbcc", null for anything else. */
export function normalizeHex(input: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return null;
  return '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase();
}
/** Hue 0–360, saturation and value 0–1. */
export function hexToHsv(color: string): { h: number; s: number; v: number } {
  const [r, g, b] = rgb(color).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
}
export function hsvToHex(h: number, s: number, v: number): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (v - v * s * Math.min(1, Math.max(0, Math.min(k, 4 - k)))) * 255;
  };
  return hex([f(5), f(3), f(1)]);
}

/** The nearest shade of a colour that can be read on `ground`. */
export function readable(color: string, ground: string, min = 4.5): string {
  const towards = luminance(rgb(ground)) > 0.3 ? '#000000' : '#ffffff';
  for (let t = 0; t <= 1; t += 0.04) {
    const c = mix(color, towards, t);
    if (contrast(c, ground) >= min) return c;
  }
  return towards;
}

/** CSS variables for a chosen colour. Any colour is allowed, so text on it and in it is worked out here. */
export function accentVars(color: string, dark: boolean): Record<string, string> {
  const paper = dark ? '#1d2024' : '#ffffff';
  // White text on it down to a contrast of 4.5, then dark text.
  const on = contrast(color, '#ffffff') >= 4.5 ? '#ffffff' : contrast(color, '#16181c') >= 4.5 ? '#16181c' : '#000000';
  return {
    '--accent': color,
    '--on-accent': on,
    // Two shades safer than needed, because it also stands on tinted ground.
    '--accent-text': readable(color, dark ? '#272b30' : '#eff0f2', 5),
    // For shapes on the paper that must stay visible (3 : 1).
    '--accent-shape': readable(color, paper, 3),
  };
}
/** Text colour on a person's colour. */
export const onColor = (color: string): string => (contrast(color, '#ffffff') >= 3.6 ? '#ffffff' : '#16181c');

/** The grounds of the app icon: around the book, and its cover. */
const ICON_GROUND = '#f3f4f6';
const ICON_COVER = '#24272d';
/** The two shades of the page edge on the app icon, on top and on the side, still visible in any colour. */
export function iconShades(color: string): { top: string; side: string } {
  let top = color;
  for (let t = 0; t <= 1 && contrast(top, ICON_GROUND) < 1.6; t += 0.04) top = mix(color, '#000000', t);
  for (let t = 0; t <= 1 && contrast(top, ICON_COVER) < 1.6; t += 0.04) top = mix(color, '#ffffff', t);
  return { top, side: mix(top, '#000000', 0.2) };
}
/** Address of an icon in someone's colour (src/worker/icons.ts). */
export const iconPath = (color: string, file: string): string => `/icon/${color.slice(1)}/${file}`;
