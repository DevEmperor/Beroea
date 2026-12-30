import { accentVars, DEFAULT_COLOR, iconPath } from '../../shared/color.ts';
import { toneVars } from '../../shared/tones.ts';
import { DEVICE, keep, kept } from './keep.ts';
import { isSize, setSize } from './size.ts';
import { isColor, object } from './sound.ts';

/** Settings that belong to this device, not to the account. */
interface Device {
  theme: 'light' | 'dark' | 'auto';
  /** null: as the system says (prefers-reduced-motion). */
  motion: boolean | null;
  /** How large everything is, in percent. */
  size: number;
  /** The hint about the home screen has been put away. */
  installAway: boolean;
  /** Own colours used last. */
  recent: string[];
}

const read = (): Device => {
  const v = kept(DEVICE);
  const d = object(v) ? v : {};
  return {
    theme: d.theme === 'light' || d.theme === 'dark' ? d.theme : 'auto',
    motion: typeof d.motion === 'boolean' ? d.motion : null,
    size: isSize(d.size) ? d.size : 100,
    installAway: d.installAway === true,
    recent: Array.isArray(d.recent) ? d.recent.filter(isColor).slice(0, 7) : [],
  };
};

export const device = $state<Device>(read());

const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');
const system = $state({ dark: darkQuery.matches, calm: calmQuery.matches });
darkQuery.addEventListener('change', (e) => ((system.dark = e.matches), apply()));
calmQuery.addEventListener('change', (e) => ((system.calm = e.matches), apply()));

export const isDark = () => (device.theme === 'auto' ? system.dark : device.theme === 'dark');
/** Whether things may move. */
export const motion = () => device.motion ?? !system.calm;

let accent = $state(DEFAULT_COLOR);
export const accentColor = () => accent;
/** The colour the page was opened with. Browsers read the icon for the home screen at that moment. */
let opened: string | null = null;
addEventListener('load', () => (opened = accent), { once: true });
export const iconIsStale = () => opened !== null && opened !== accent;

export function apply() {
  const root = document.documentElement;
  const dark = isDark();
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.motion = motion() ? 'on' : 'off';
  const tones = toneVars(accent, dark);
  for (const [k, v] of Object.entries({ ...accentVars(accent, dark), ...tones })) root.style.setProperty(k, v);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', edge === null ? (dark ? '#141619' : '#eff0f2') : tones[`--t${edge}`]);
}

/** The tone of the picture that reaches the upper edge of the screen, null for the plain ground. */
let edge: number | 'g' | null = null;
/** The bar with the clock takes on the colour of what lies below it. */
export function setEdge(tone: number | 'g' | null) {
  if (tone === edge) return;
  edge = tone;
  apply();
}

/** The icon in the tab and on the home screen of an iPhone. The manifest gets its icons from the server. */
function setIcons() {
  const icon = (rel: string, own: string, file: string) => document.querySelector(rel)?.setAttribute('href', accent === DEFAULT_COLOR ? own : iconPath(accent, file));
  icon('link[rel=icon][type="image/svg+xml"]', '/icon.svg', 'icon.svg');
  icon('link[rel=apple-touch-icon]', '/apple-touch-icon.png', '180.png');
}

export function setAccent(color: string) {
  if (color === accent) return;
  accent = color;
  apply();
  setIcons();
}

export function setDevice(change: Partial<Device>) {
  Object.assign(device, change);
  keep(DEVICE, device);
  if (change.size) setSize(change.size);
  apply();
}

setSize(device.size);
apply();
