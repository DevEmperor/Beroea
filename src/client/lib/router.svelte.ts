// Tiny history router: the path, the hash (tokens in e-mail links) and the sheet that lies over the page.
// A sheet has its own entry in the history, so "back" on a phone closes it instead of leaving the page.

export type Sheet =
  | { kind: 'day'; day: number }
  | { kind: 'book'; book: number }
  | { kind: 'feast'; month: number; books: number[]; all: boolean }
  | { kind: 'own' }
  | { kind: 'invite'; group: string }
  | { kind: 'new-group' }
  | { kind: 'group'; group: string }
  | { kind: 'member'; group: string; user: string }
  | { kind: 'install' }
  | { kind: 'color' }
  | { kind: 'picture' }
  | { kind: 'start' }
  | { kind: 'tool' }
  | { kind: 'remind' }
  | { kind: 'library'; part: string; now: string }
  | { kind: 'admin-user'; user: string }
  | { kind: 'admin-group'; group: string }
  | { kind: 'confirm' }
  | { kind: 'email' }
  | { kind: 'password' }
  | { kind: 'delete' };

/** The addresses of version 1.0. They are still in e-mails and in links that were sent to friends. */
const MOVED: Record<string, string> = {
  '/gruppe': '/group', '/rueckblick': '/review', '/einstellungen': '/settings', '/plan/druck': '/plan/print', '/anmelden': '/login', '/registrieren': '/register',
  '/passwort': '/forgot-password', '/neues-passwort': '/reset-password', '/bestaetigen': '/confirm', '/impressum': '/imprint', '/datenschutz': '/privacy',
};
const newer = MOVED[location.pathname.replace(/(.)\/$/, '$1')] ?? location.pathname.replace(/^\/einladung\//, '/invite/');
if (newer !== location.pathname) history.replaceState(history.state, '', newer + location.search + location.hash);

export const route = $state<{ path: string; hash: string; search: URLSearchParams; sheet: Sheet | null }>({
  path: location.pathname,
  hash: location.hash.slice(1),
  search: new URLSearchParams(location.search),
  sheet: null,
});

// A reloaded page starts without its sheet.
if (history.state?.sheet) history.replaceState({ ...history.state, sheet: null }, '');

function read() {
  route.path = location.pathname;
  route.hash = location.hash.slice(1);
  route.search = new URLSearchParams(location.search);
  route.sheet = history.state?.sheet ?? null;
}

/** How the change of a page is shown (set by lib/motion). */
let transition: (from: string, to: string, change: () => void) => void = (_f, _t, change) => change();
export const onNavigate = (t: typeof transition) => (transition = t);

const scrolls = new Map<string, number>();

/** Writes the history. Browsers refuse that after very many changes in a short time (Safari with an error). */
function write(how: 'pushState' | 'replaceState', state: unknown, to?: string): boolean {
  try {
    history[how](state, '', to);
    return true;
  } catch {
    return false;
  }
}

/** A step back is under way: the browser takes it a moment later. A second one now would leave the page. */
let leaving: ReturnType<typeof setTimeout> | undefined;
function stepBack() {
  if (leaving) return;
  leaving = setTimeout(() => (leaving = undefined), 600);
  history.back();
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (to === location.pathname + location.search + location.hash && !route.sheet) {
    scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const from = location.pathname;
  scrolls.set(from, scrollY);
  // A page opened from a sheet takes the sheet's place in the history.
  if (!write(opts.replace || route.sheet ? 'replaceState' : 'pushState', { internal: true }, to)) return location.assign(to);
  transition(from, location.pathname, () => {
    read();
    if (!opts.replace) scrollTo(0, 0);
  });
}

/** Go back within the app, or to `fallback` when the page was opened directly. */
export function back(fallback = '/') {
  if (history.state?.internal) stepBack();
  else navigate(fallback, { replace: true });
}

export function openSheet(sheet: Sheet) {
  const state = { ...history.state, internal: true, sheet: $state.snapshot(sheet) };
  // With "#words" in the address the browser would jump there again when the sheet closes. It has served its purpose.
  if (location.hash) write('replaceState', history.state, location.pathname + location.search);
  // From one sheet to the next: the new one replaces the old one. Without an entry it opens all the same.
  write(route.sheet ? 'replaceState' : 'pushState', state);
  route.sheet = sheet;
}

export function closeSheet() {
  if (!route.sheet) return;
  if (history.state?.sheet) stepBack();
  else route.sheet = null;
}

addEventListener('popstate', () => {
  clearTimeout(leaving);
  leaving = undefined;
  const from = route.path;
  if (from === location.pathname) return read();
  transition(from, location.pathname, () => {
    read();
    scrollTo(0, scrolls.get(location.pathname) ?? 0);
  });
});

// Internal links: <a href="/…"> navigates without reloading.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element | null)?.closest?.('a');
  if (!a || a.target || a.hasAttribute('download')) return;
  const href = a.getAttribute('href');
  if (!href || !href.startsWith('/') || href.startsWith('//') || href.startsWith('/api/')) return;
  e.preventDefault();
  navigate(href);
});

/** Matches "/quiz/:day" against the current path. */
export function match(pattern: string, path = route.path): Record<string, string> | null {
  const p = pattern.split('/').filter(Boolean);
  const s = path.split('/').filter(Boolean);
  if (p.length !== s.length) return null;
  const out: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) {
      try {
        out[p[i].slice(1)] = decodeURIComponent(s[i]);
      } catch {
        return null;
      }
    } else if (p[i] !== s[i]) return null;
  }
  return out;
}
