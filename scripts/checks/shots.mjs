// Pictures for the README (docs/screenshots/*.webp) and the preview picture for shared links
// (public/og.png), from the local server with the made-up people of seed.mjs. Needs ImageMagick.
//   SCALE=2 node scripts/checks/shots.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { BASE, browser, OUT, signIn, sleep } from './cdp.mjs';

const root = new URL('../../', import.meta.url).pathname;
mkdirSync(root + 'docs/screenshots', { recursive: true });
const NOW = '2027-02-09T06:40';
const cookies = await Promise.all([signIn(0), signIn(1), signIn(2), signIn(5)]);
// Miriam is reading right now.
await cookies[1].call('POST', 'reading', { day: 23 });

const b = await browser('shots', { cookie: cookies[0].cookie, now: NOW });
const save = async (name) => execFileSync('magick', [await b.shot(name + '.png'), '-quality', '88', '-define', 'webp:method=6', `${root}docs/screenshots/${name}.webp`]);

await b.scheme('light');
await b.size(1280, 800);
await b.go('/', 1800);
await save('today-desktop');
await b.size(390, 780);
await b.go('/', 1800);
await save('today-phone');
await b.go('/quiz/23', 900);
await b.click('.opts button', 'fürchte Gott nicht umsonst', { wait: 900 });
await save('quiz-phone');
// Everyone walks up the mountain first.
await b.go('/group', 4000);
await save('group-phone');
// Hanna is in her second year.
await b.send('Network.setCookie', { name: 'beroea_session', value: cookies[3].cookie, url: BASE, httpOnly: true });
await b.evaluate('localStorage.clear()');
await b.go('/review', 2500);
await save('review-phone');
await b.scheme('dark');
await b.go('/plan', 2500);
await save('plan-phone');

// 1200 × 630, without the buttons of the start page.
await b.send('Network.clearBrowserCookies');
await b.evaluate('localStorage.clear()');
await b.scheme('light');
await b.size(1200, 630, false);
await b.go('/', 1500);
await b.evaluate(`(() => {
  const s = document.createElement('style');
  s.textContent = 'body { zoom: 1 !important } main > .first { zoom: 1.2 } .cover { min-height: 525px !important; border-radius: 0 !important } .cover .words { align-self: end } header .btn, .acts, .lead, .start { display: none !important }';
  document.head.append(s);
})()`);
await sleep(500);
execFileSync('magick', [await b.shot('og-large.png'), '-resize', '1200x630', '-strip', '-define', 'png:compression-level=9', root + 'public/og.png']);
b.close();
console.log('Written to docs/screenshots/ and public/og.png, raw pictures in ' + OUT);
process.exit(0);
