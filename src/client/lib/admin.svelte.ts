// What the pages for whoever runs the app have in common.

/** Counts what was changed in a sheet, so the list behind it asks again. */
export const changes = $state({ n: 0 });
export const changed = () => void changes.n++;

/** "30. Dezember 2026" */
export const date = (at: number | null): string => (at ? new Date(at).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : 'noch nie');
/** "30. Dezember 2026, 17:40" */
export const moment = (at: number): string => `${date(at)}, ${new Date(at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;

export function size(bytes: number): string {
  const mb = bytes / 1024 / 1024;
  return mb < 1 ? `${Math.round(bytes / 1024)} KB` : `${mb.toLocaleString('de-DE', { maximumFractionDigits: mb < 10 ? 1 : 0 })} MB`;
}

const BROWSERS: [RegExp, string][] = [
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Edg(A|iOS)?\//, 'Edge'],
  [/OPR\//, 'Opera'],
  [/(Firefox|FxiOS)\//, 'Firefox'],
  [/(Chrome|CriOS)\//, 'Chrome'],
  [/Version\/.*Safari\//, 'Safari'],
];
const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X/, 'Mac'],
  [/CrOS/, 'Chromebook'],
  [/Linux/, 'Linux'],
];
/** "Chrome auf Android" from what a browser calls itself. */
export function deviceName(agent: string | null): string {
  const find = (list: [RegExp, string][]) => list.find(([re]) => re.test(agent ?? ''))?.[1];
  const [browser, system] = [find(BROWSERS), find(SYSTEMS)];
  return browser && system ? `${browser} auf ${system}` : (browser ?? system ?? 'Unbekannter Browser');
}
