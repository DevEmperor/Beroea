import { toast } from './toasts.svelte.ts';

/**
 * A new version of Beröa: the page compares the version it runs with the one the server runs and offers to
 * reload when the server's is newer. The server names its version when the live connection opens (after a
 * release every connection reopens, so open devices learn it within seconds). Without a connection the
 * page asks /api/health when it comes back to the screen or online, and every few minutes. Comparing
 * versions means the notice never comes again after the reload.
 */
const RUNNING: string = __APP_VERSION__;
export const update = $state({ available: false });

/** -1, 0 or 1 as `a` is older, the same or newer than `b` ("0.21.0" style, anything else counts as equal). */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(/[.-]/).map(Number);
  const pb = b.split(/[.-]/).map(Number);
  if (pa.some(Number.isNaN) || pb.some(Number.isNaN)) return 0;
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

export function serverVersion(v: string | undefined) {
  if (!v || update.available || compareVersions(v, RUNNING) <= 0) return;
  update.available = true;
  // Let the service worker fetch the new files right away, so they are there offline as well.
  navigator.serviceWorker
    ?.getRegistration()
    .then((r) => r?.update())
    .catch(() => {});
  toast('Eine neue Version ist da', { ms: 0, action: { label: 'Neu laden', run: () => location.reload() } });
}

export async function checkVersion() {
  if (update.available || navigator.onLine === false) return;
  try {
    const r = await fetch('/api/health', { cache: 'no-store' });
    if (r.ok) serverVersion(((await r.json()) as { version?: string }).version);
  } catch {
    // Offline, or the server is just restarting: the next check will do.
  }
}
