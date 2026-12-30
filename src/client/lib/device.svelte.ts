import { accentVars, DEFAULT_COLOR, iconPath } from '../../shared/color.ts';

/** Settings that belong to this device, not to the account. */
interface Device {
  theme: 'light' | 'dark' | 'auto';
  /** null: as the system says (prefers-reduced-motion). */
  motion: boolean | null;
  /** The hint about the home screen has been put away. */
  installAway: boolean;
  /** Own colours used last. */
  recent: string[];
}

const KEY = 'beroea.device';
const FRESH: Device = { theme: 'auto', motion: null, installAway: false, recent: [] };
const read = (): Device => {
  try {
    return { ...FRESH, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { ...FRESH };
  }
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

let accent = DEFAULT_COLOR;
/** The colour the page was opened with. Browsers read the icon for the home screen at that moment. */
let opened: string | null = null;
addEventListener('load', () => (opened = accent), { once: true });
export const iconIsStale = () => opened !== null && opened !== accent;

export function apply() {
  const root = document.documentElement;
  const dark = isDark();
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.motion = motion() ? 'on' : 'off';
  for (const [k, v] of Object.entries(accentVars(accent, dark))) root.style.setProperty(k, v);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#141619' : '#eff0f2');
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
  try {
    localStorage.setItem(KEY, JSON.stringify(device));
  } catch {
    // Private window without storage: the setting lasts until the page is closed.
  }
  apply();
}

apply();
