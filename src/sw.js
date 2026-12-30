// Service worker: keeps the app usable without a connection and shows notifications.
// The file list is filled in at build time (see vite.config.ts).
const VERSION = '__VERSION__';
const PRECACHE = "__PRECACHE__";
const PREFIX = 'beroea-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        // The version before this one stays: a page still open with it can load the parts it has not used yet.
        const older = keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).sort((a, b) => parseInt(b.slice(PREFIX.length), 36) - parseInt(a.slice(PREFIX.length), 36));
        return Promise.all(older.slice(1).map((k) => caches.delete(k)));
      })
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') {
    // Pages from the network first, so updates arrive. Without a connection the kept one.
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy));
          }
          return res;
        })
        .catch(() => caches.match('/').then((r) => r || new Response('Offline', { status: 503 }))),
    );
    return;
  }
  // Built files carry a hash in their name: kept once loaded.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && url.pathname.startsWith('/assets/')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

self.addEventListener('push', (event) => {
  let n = {};
  try {
    n = event.data.json();
  } catch {
    // Every push has to show something, otherwise browsers withdraw the permission.
  }
  event.waitUntil(
    self.registration.showNotification(n.title || 'Beröa', {
      body: n.body || '',
      tag: n.tag || 'beroea',
      icon: n.icon || '/icon-192.png',
      badge: '/badge.png',
      lang: 'de',
      data: { url: n.url || '/' },
      ...(n.action ? { actions: [{ action: 'open', title: n.action }] } : {}),
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (!open) return self.clients.openWindow(url);
      await open.focus();
      open.postMessage({ open: url });
    }),
  );
});

// The browser has renewed the subscription on its own.
self.addEventListener('pushsubscriptionchange', (event) => {
  const old = event.oldSubscription;
  event.waitUntil(
    (async () => {
      const sub = event.newSubscription || (old && (await self.registration.pushManager.subscribe(old.options)));
      if (sub) await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Beroea': '1' }, body: JSON.stringify(sub) });
    })().catch(() => {}),
  );
});
