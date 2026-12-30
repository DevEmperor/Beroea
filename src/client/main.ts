import { mount } from 'svelte';
import Root from './Root.svelte';
import './app.css';
import './lib/taps.ts';
// Listens for the browser's offer to install from the first moment on.
import './lib/push.svelte.ts';
import { checkVersion } from './lib/update.svelte.ts';

// A page left open over an update may ask for a part (the quiz of a month) that the server no longer has.
// Then load the new version instead, once and only online.
addEventListener('vite:preloadError', (e) => {
  if (!navigator.onLine) return;
  try {
    const last = Number(sessionStorage.getItem('beroea.reloadedAt') || 0);
    if (Date.now() - last < 30_000) return;
    sessionStorage.setItem('beroea.reloadedAt', String(Date.now()));
  } catch {
    // Without session storage a loop cannot be ruled out: leave the message on the page.
    return;
  }
  e.preventDefault();
  location.reload();
});

mount(Root, { target: document.getElementById('app')! });

if (import.meta.env.PROD) {
  // Connected pages hear of a new version from the live connection (lib/update). Every page also asks when
  // it comes back to the screen or online, and every five minutes while it is on screen.
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void checkVersion());
  addEventListener('online', () => void checkVersion());
  setInterval(() => document.visibilityState === 'visible' && void checkVersion(), 5 * 60 * 1000);
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void reg.update().catch(() => {}));
    } catch (e) {
      console.warn('Service worker not registered', e);
    }
  });
}
