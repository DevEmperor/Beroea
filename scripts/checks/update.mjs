// The notice about a new version, end to end. Two pages stay open while the server is swapped for a newer
// one (as by a release): one signed in, which hears of it over the live connection, and a guest, who asks
// when the page comes back to the screen. Start it, wait for READY, then swap the server.
//
// Locally, with two production builds, the second one newer:
//   npm run build && npm run preview
//   BASE=http://localhost:5191 node scripts/checks/update.mjs
//   BEROEA_VERSION=0.99.0 npm run build    (and restart the preview)
// Around a real release (guest only, no accounts are used there):
//   BASE=https://beroea.app node scripts/checks/update.mjs
import { BASE, browser, LOCAL, report, signIn, sleep } from './cdp.mjs';

const { check, note, done } = report();
const NOTICE = `[...document.querySelectorAll('.toast')].filter((e) => e.textContent.includes('Eine neue Version ist da')).length`;
const health = async () => (await (await fetch(`${BASE}/api/health`, { cache: 'no-store' })).json()).version;

const pages = [];
if (LOCAL) {
  const member = await browser('update-member', { cookie: (await signIn(0)).cookie });
  await member.go('/plan', 0);
  pages.push({ name: 'signed-in page', b: member, live: true });
}
const guest = await browser('update-guest');
await guest.go('/', 0);
pages.push({ name: 'guest', b: guest, live: false });
await sleep(2500);
const old = await health();
for (const p of pages) check(`${p.name}: no notice while nothing is new`, (await p.b.evaluate(NOTICE)) === 0);
console.log(`READY: the server runs ${old}, now swap it`);

let newAt = 0;
let version = old;
for (let i = 0; i < 240 && pages.some((p) => !p.at); i++) {
  await sleep(500);
  version = await health().catch(() => version);
  if (version !== old) newAt ||= Date.now();
  for (const p of pages) {
    // Without a live connection the page asks when it returns to the screen. For a few seconds after a real
    // release the old version may still answer somewhere, so return more than once.
    if (!p.live && newAt && i % 6 === 0) await p.b.evaluate(`void document.dispatchEvent(new Event('visibilitychange'))`);
    if (!p.at && (await p.b.evaluate(NOTICE).catch(() => 0))) p.at = Date.now();
  }
}
for (const p of pages) check(`${p.name}: notice about ${version}`, !!p.at, p.at ? `${((p.at - newAt) / 1000).toFixed(1)} s after the new server answered` : 'none');

const first = pages[0].b;
await first.shot('update-notice.png');
await first.click('.toast button', 'Neu laden', { wait: 3500 });
check('after "Neu laden" the notice is gone and stays away', (await first.evaluate(NOTICE)) === 0);
if (LOCAL) {
  await first.go('/settings', 1500);
  const text = await first.text();
  check('the settings show the new version', text.includes(`Version ${version}`), /Version [\d.]+/.exec(text)?.[0]);
}
for (const p of pages) p.b.close();
done();
