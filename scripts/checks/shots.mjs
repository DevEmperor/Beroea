// Pictures for the README (docs/screenshots/*.webp) and the preview picture for shared links
// (public/og.png), from the local server with the made-up people of seed.mjs. Needs ImageMagick.
//   SCALE=2 node scripts/checks/shots.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { browser, OUT, signIn, sleep } from './cdp.mjs';

const root = new URL('../../', import.meta.url).pathname;
mkdirSync(root + 'docs/screenshots', { recursive: true });
const NOW = '2027-02-09T06:40';
const cookies = await Promise.all([signIn(0), signIn(1), signIn(2)]);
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
await b.scheme('dark');
await b.go('/gruppe', 1500);
await save('group-phone');
await b.go('/rueckblick', 1500);
await save('review-phone');

// 1200 × 630, without the buttons of the start page.
await b.send('Network.clearBrowserCookies');
await b.evaluate('localStorage.clear()');
await b.scheme('light');
await b.size(1200, 630, false);
await b.go('/', 3000);
await b.evaluate(`(() => {
  const s = document.createElement('style');
  s.textContent = 'main > * { zoom: 1.22 } header .btn, .acts, input[type=range], main section ~ section p, main section ~ section ~ section { display: none !important }';
  document.head.append(s);
  const r = document.querySelector('input[type=range]');
  r.value = Math.round(Number(r.max) * 0.42);
  r.dispatchEvent(new Event('input', { bubbles: true }));
})()`);
await sleep(500);
execFileSync('magick', [await b.shot('og-large.png'), '-resize', '1200x630', '-strip', '-define', 'png:compression-level=9', root + 'public/og.png']);
b.close();
console.log('Written to docs/screenshots/ and public/og.png, raw pictures in ' + OUT);
process.exit(0);
