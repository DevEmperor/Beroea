/** Colours of the page edge to choose from, close to each other in lightness so none shouts. */
export const SWATCHES: [hex: string, name: string][] = [
  ['#c4252d', 'Rotschnitt'],
  ['#a34c00', 'Kupferschnitt'],
  ['#846400', 'Goldschnitt'],
  ['#2a7a3b', 'Grünschnitt'],
  ['#00757d', 'Petrolschnitt'],
  ['#2060c9', 'Blauschnitt'],
  ['#7a45b5', 'Violettschnitt'],
  ['#a82f6b', 'Beerenschnitt'],
  ['#4d5663', 'Grauschnitt'],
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
