import { accentVars } from './color.ts';

/** Settings that belong to this device, not to the account. */
interface Device {
  theme: 'light' | 'dark' | 'auto';
  /** null: as the system says (prefers-reduced-motion). */
  motion: boolean | null;
}

const KEY = 'beroea.device';
const read = (): Device => {
  try {
    return { theme: 'auto', motion: null, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { theme: 'auto', motion: null };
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

let accent = '#c4252d';

/** Counts up with every change of colours, for everything drawn on a canvas. */
export const painted = $state({ n: 0 });

export function apply() {
  const root = document.documentElement;
  const dark = isDark();
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.motion = motion() ? 'on' : 'off';
  for (const [k, v] of Object.entries(accentVars(accent, dark))) root.style.setProperty(k, v);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#141619' : '#eff0f2');
  painted.n++;
}

export function setAccent(color: string) {
  if (color === accent) return;
  accent = color;
  apply();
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
