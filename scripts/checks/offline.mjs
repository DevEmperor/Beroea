// The built app without a connection, and a notification from the server to the screen. Needs a
// production build on the server, because only there the service worker is registered:
//   npm run build && npm run preview        (and then, next to it)
//   BASE=http://localhost:5191 node scripts/checks/offline.mjs
import { BASE, browser, LOCAL, report, signIn, sleep } from './cdp.mjs';

if (!LOCAL) throw new Error('Only for the local server');
const { check, note, done } = report();
const { cookie } = await signIn(3);
const b = await browser('offline', { cookie, now: '2027-02-09T06:40' });
await b.size(390, 844);
await b.go('/', 1800);
const cached = await b.evaluate(`(async () => { if (!(await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 8000))]))) throw new Error('No service worker. Is BASE the built app?'); for (const k of await caches.keys()) if (k.startsWith('beroea-')) return (await (await caches.open(k)).keys()).length; return 0; })()`);
check('service worker installed, files kept', cached > 10, `${cached} files`);

// Speed of a second visit, straight from what is kept.
await b.go('/', 1200);
const t = await b.evaluate(`JSON.stringify({ paint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime, bytes: performance.getEntriesByType('resource').reduce((n, r) => n + r.transferSize, 0) })`);
note('second visit: ' + t);

const lea = await signIn(3);
const onServer = async () => (await lea.call('GET', 'state')).json.ticks.filter((x) => x[1]).length;
const before = await onServer();
const offline = (on) => b.send('Network.emulateNetworkConditions', { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await offline(true);
b.errors.length = 0;
await b.go('/', 1200);
let text = await b.text();
check('opens without a connection', text.includes('Hiob 1–5'), text.slice(0, 80).replace(/\s+/g, ' '));
check('and says so', text.includes('Ohne Verbindung'));
check('with the picture of the month', await b.evaluate(`!!document.querySelector('.scene svg')`));
await b.click('.list .slot:not(.shut) .tick');
await sleep(500);
const count = () => b.evaluate(`document.querySelector('.card header .nb .vh')?.textContent`);
const offlineCount = await count();
await b.go('/plan', 900);
check('other pages open too', (await b.text()).includes('Februar'));
await b.go('/', 900);
check('a tick made offline survives a restart', (await count()) === offlineCount, `${await count()}`);
await offline(false);
await b.evaluate(`dispatchEvent(new Event('online'))`);
await sleep(1500);
const after = await onServer();
check('and reaches the server when the connection is back', after === before + 1, `${before} → ${after}`);
await b.click('.list .slot:not(.shut) .tick');
await sleep(700);

// A push message as the server sends it, handed to the service worker by the browser itself.
await b.send('Browser.grantPermissions', { origin: BASE, permissions: ['notifications'] });
let registration = null;
const versions = [];
await b.on('ServiceWorker.workerRegistrationUpdated', (p) => (registration = p.registrations.find((r) => !r.isDeleted) ?? registration));
await b.on('ServiceWorker.workerVersionUpdated', (p) => versions.push(...p.versions));
await b.send('ServiceWorker.enable');
await sleep(400);
await b.send('ServiceWorker.deliverPushMessage', {
  origin: BASE,
  registrationId: registration.registrationId,
  data: JSON.stringify({ title: 'Miriam liest gerade', body: 'Hiob 1–5, etwa 10 Minuten', tag: 'start-x', url: '/?read=23', action: 'Mitlesen' }),
});
await sleep(700);
const shown = await b.evaluate(`navigator.serviceWorker.ready.then((r) => r.getNotifications()).then((n) => n.map((x) => x.title + ' | ' + x.body + ' | ' + x.data?.url).join())`);
check('a push message becomes a notification', shown === 'Miriam liest gerade | Hiob 1–5, etwa 10 Minuten | /?read=23', shown);
await b.go('/?read=23', 1100);
check('its link opens the reading', await b.evaluate(`document.querySelector('dialog[open] h2')?.textContent === 'Hiob 1–5' && location.search === ''`));
const odd = b.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|WebSocket/.test(e));
check('nothing else in the console', !odd.length, odd.slice(0, 2).join(' | ').slice(0, 300));
b.close();
done();
