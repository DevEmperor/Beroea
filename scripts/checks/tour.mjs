// Takes pictures of every page in the states and sizes that matter and checks each for things that are
// wrong in any design: content wider than the screen, tap targets that are too small, text with too little
// contrast, messages in the console. Needs seed.mjs.
//   node scripts/checks/tour.mjs [part of a scene name ...]
// With DRAWN=150 everything is drawn as large as the settings allow, on a phone that is a very narrow page.
import { browser, OUT, report, signIn, sleep } from './cdp.mjs';

const DRAWN = Number(process.env.DRAWN) || 0;

const only = process.argv.slice(2);
const { check, note, done } = report();
const SIZES = { phone: [390, 844], small: [320, 640], tablet: [820, 1180], desktop: [1360, 860] };

/** Runs in the page: what is too wide, too small to tap or too pale to read. */
const LOOK = `(() => {
  const out = [];
  const W = innerWidth;
  // What counts for a finger is the size on the screen: 40 pixels as designed, drawn at nine tenths.
  const Z = 0.9 / visualViewport.scale;
  if (document.documentElement.scrollWidth > W) out.push('page is ' + document.documentElement.scrollWidth + ' wide');
  const name = (e) => (e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).split(' ')[0] : '') + ' "' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30) + '"');
  const dialog = document.querySelector('dialog[open]');
  const root = dialog ?? document;
  const visible = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('[inert]');
  for (const e of root.querySelectorAll('a, button, input, select, [role=switch]')) {
    if (!visible(e) || e.closest('.vh') || e.matches('.vh, [tabindex="-1"]')) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || e.type === 'range') continue;
    const inText = e.tagName === 'A' && getComputedStyle(e).display === 'inline';
    const label = e.closest('label');
    const box = label ? label.getBoundingClientRect() : r;
    // The books on the shelf are as narrow as books are, but very tall.
    const narrow = e.closest('.shelf') ? 24 : 40;
    if (!inText && (box.height / Z < 39.9 || box.width / Z < narrow - 0.1)) out.push('small target ' + Math.round(box.width) + 'x' + Math.round(box.height) + ' ' + name(e));
    // What lies in a row that moves sideways may reach further.
    let row = e.parentElement;
    while (row && !(row.scrollWidth > row.clientWidth + 1 && getComputedStyle(row).overflowX === 'auto')) row = row.parentElement;
    if (!row && (r.right > W + 1 || r.left < -1)) out.push('outside ' + name(e));
  }
  // Buttons keep to one line.
  for (const e of root.querySelectorAll('.btn, .seg button')) {
    if (!visible(e)) continue;
    const range = document.createRange();
    range.selectNodeContents(e);
    const words = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    const lines = new Set();
    while (words.nextNode()) if (words.currentNode.textContent.trim()) { range.selectNodeContents(words.currentNode); for (const r of range.getClientRects()) lines.add(Math.round(r.top / 8)); }
    if (lines.size > 1) out.push('button on ' + lines.size + ' lines ' + name(e));
  }
  // Contrast of every piece of text against the first opaque ground behind it.
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  // Words on a picture stand on its darkest tone, or at the top on the tone the picture begins with.
  const onPicture = (e) => { const p = e.closest('[data-ground]'); return p && rgba(getComputedStyle(p).getPropertyValue(p.dataset.ground)); };
  const ground = (e) => { const p = onPicture(e); if (p) { let g = p; const own = []; for (let x = e; x && !x.dataset.ground; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] > 0) own.push(c); } for (const c of own.reverse()) g = over(c, g); return g; } const stack = []; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] > 0) stack.push(c); if (c[3] > 0.99) break; } let g = [255, 255, 255, 1]; for (const c of stack.reverse()) g = over(c, g); return g; };
  const seen = new Set();
  const walk = document.createTreeWalker(dialog ?? document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode;
    const e = t.parentElement;
    if (!t.textContent.trim() || !visible(e) || e.closest('.vh, [disabled], script, style, .fill')) continue;
    const s = getComputedStyle(e);
    const g = ground(e);
    const c = over(rgba(s.color), g);
    const [a, b] = [lum(c), lum(g)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && Number(s.fontWeight) >= 700);
    if (ratio < (big ? 3 : 4.5)) { const k = 'contrast ' + ratio.toFixed(2) + ' ' + name(e); if (!seen.has(k)) { seen.add(k); out.push(k); } }
    // Text that is cut off.
    if (e.scrollWidth > e.clientWidth + 1 && s.overflow !== 'visible' && s.display !== 'inline' && e.clientWidth) out.push('cut off ' + name(e));
  }
  return out;
})()`;

const now = '2027-02-09T06:40';
const jonas = (await signIn(0)).cookie;
const lea = (await signIn(3)).cookie;
const hanna = (await signIn(5)).cookie;
const code = (await (await fetch(`${process.env.BASE ?? 'http://localhost:5190'}/api/state`, { headers: { Cookie: `beroea_session=${jonas}` } })).json()).groups[0].invite;
/** Shows the celebration for a month or a book without marking anything as read. */
const feast = async (b, day) => {
  await b.evaluate(`import('/src/client/lib/feast.svelte.ts').then((m) => m.celebrate(${day}, new Set(Array.from({ length: ${day} }, (_, i) => i))))`);
  await sleep(3200);
};
/** Opens a sheet without the way to it. */
const sheet = async (b, kind) => {
  await b.evaluate(`history.pushState({ internal: true, sheet: { kind: '${kind}' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`);
  await sleep(600);
};
/** [name, account, pretended date, path, what to do then, sizes] */
const all = Object.keys(SIZES);
const SCENES = [
  ['start', null, null, '/', null, all],
  ['login', null, null, '/login', null, ['phone', 'desktop']],
  ['register', null, null, '/register', null, ['phone', 'small', 'desktop']],
  ['register-password', null, null, '/register', (b) => b.click('[role=radio]', 'Passwort'), ['phone']],
  ['code', null, null, '/login', async (b) => { await b.type('input[type=email]', `maximilian-alexander.muster-${process.pid}@example.com`); await b.click('.btn', 'Code per E-Mail', { wait: 1200 }); }, ['phone', 'small', 'desktop']],
  ['remind', jonas, now, '/settings', (b) => sheet(b, 'remind'), ['phone', 'small', 'desktop']],
  ['begin', jonas, now, '/', (b) => sheet(b, 'start'), all],
  ['begin-past', jonas, now, '/', async (b) => { await sheet(b, 'start'); await b.click('[aria-label="Ein Jahr zurück"]'); await b.click('dialog .months button', 'Sep'); await b.click('dialog label.set'); }, ['phone', 'small', 'desktop']],
  ['tool', jonas, now, '/', (b) => sheet(b, 'tool'), all],
  ['tool-partial', jonas, now, '/', async (b) => { await sheet(b, 'tool'); await b.click('dialog [role=radio]', 'YouVersion'); await b.click('dialog [role=combobox]'); await b.click('dialog [role=option]', 'Neue Genfer'); }, ['phone', 'small']],
  ['tool-list', jonas, now, '/', async (b) => { await sheet(b, 'tool'); await b.click('dialog [role=combobox]'); }, ['phone', 'small', 'desktop']],
  ['forgot', null, null, '/forgot-password', null, ['phone']],
  ['imprint', null, null, '/imprint', null, ['phone', 'desktop']],
  ['privacy', null, null, '/privacy', null, ['phone', 'small']],
  ['print', null, null, '/plan/print', null, ['phone', 'desktop']],
  ['today', jonas, now, '/', null, all],
  ['today-before', jonas, '2026-12-30T21:00', '/', null, ['phone', 'desktop']],
  ['today-free', jonas, '2027-02-20T07:00', '/', null, ['phone', 'desktop']],
  ['today-free-none', lea, '2027-02-20T07:00', '/', null, ['phone']],
  ['today-new-month', lea, '2027-03-01T07:00', '/', null, ['phone', 'desktop']],
  ['today-end', jonas, '2029-01-10T07:00', '/', null, ['phone']],
  ['today-lea', lea, now, '/', null, ['phone', 'small', 'desktop']],
  ['today-all', jonas, now, '/', (b) => b.click('.fold', 'Alle 15'), ['phone']],
  ['today-hanna', hanna, now, '/', null, all],
  ['plan', jonas, now, '/plan', null, all],
  ['plan-hanna', hanna, now, '/plan', null, all],
  ['plan-read', hanna, now, '/plan?month=5', null, ['phone', 'small', 'desktop']],
  ['review-hanna', hanna, now, '/review', null, all],
  ['book', hanna, now, '/review', (b) => b.click('.shelf button', 'Jesaja'), ['phone', 'small', 'desktop']],
  ['book-read', hanna, now, '/review', (b) => b.click('.shelf button', 'Jona'), ['phone', 'desktop']],
  ['feast', hanna, now, '/', (b) => feast(b, 44), all],
  ['feast-books', hanna, now, '/', (b) => feast(b, 149), ['phone', 'small']],
  ['feast-end', hanna, now, '/', (b) => feast(b, 359), ['phone', 'small']],
  ['finished', hanna, now, '/', (b) => feast(b, 208), ['phone', 'small', 'desktop']],
  ['finished-three', hanna, now, '/plan', (b) => feast(b, 347), ['phone', 'small']],
  ['plan-open', jonas, now, '/plan', (b) => b.click('button', 'Nur offene'), ['phone', 'desktop']],
  ['plan-month', jonas, now, '/plan?month=13', null, ['phone', 'desktop']],
  ['plan-books', jonas, now, '/plan', async (b) => { await b.click('[aria-label="Eine Stelle suchen"]'); await b.type('input[type=search]', 'r'); await sleep(300); }, ['phone', 'desktop']],
  ['plan-search', jonas, now, '/plan', async (b) => { await b.click('[aria-label="Eine Stelle suchen"]'); await b.type('input[type=search]', 'Römer 8'); await sleep(300); }, ['phone', 'small']],
  ['group', jonas, now, '/group', null, all],
  ['review', jonas, now, '/review', null, all],
  ['settings', jonas, now, '/settings', null, all],
  ['invitation', null, null, `/invite/${code}`, null, all],
  ['invitation-in', jonas, now, `/invite/${code}`, null, ['phone', 'desktop']],
  ['quiz', jonas, now, '/quiz/23', null, ['phone', 'desktop']],
  ['quiz-small', jonas, now, '/quiz/11', null, ['small']],
  ['day', jonas, now, '/', (b) => b.click('.row', 'Hiob'), all],
  ['own', jonas, '2027-02-20T07:00', '/', (b) => b.click('button', 'Etwas anderes aussuchen'), ['phone', 'desktop']],
  ['invite', jonas, now, '/group', (b) => b.click('.more', 'Freunde einladen'), ['phone', 'desktop']],
  ['group-sheet', jonas, now, '/group', (b) => b.click('[aria-label="Gruppe verwalten"]'), ['phone', 'small']],
  ['member', jonas, now, '/group', (b) => b.click('li button', 'Miriam'), ['phone', 'desktop']],
  ['member-long', jonas, now, '/group', (b) => b.click('li button', 'Maximilian'), ['small']],
  ['install', jonas, now, '/settings', (b) => b.click('.set', 'Startbildschirm'), ['phone']],
  ['color', jonas, now, '/settings', (b) => b.click('button[title="Eigene Farbe"]'), ['phone', 'small', 'desktop']],
  ['picture', jonas, now, '/settings', (b) => b.photo('input[type=file]', new URL('faces/jonas.jpg', import.meta.url)), ['phone', 'small', 'desktop']],
  ['confirm', jonas, now, '/settings', (b) => b.click('.set', 'E-Mail-Adresse bestätigen'), ['phone']],
  ['password', jonas, now, '/settings', (b) => b.click('.set', 'Passwort ändern'), ['phone']],
  ['delete', jonas, now, '/settings', (b) => b.click('.set', 'Konto löschen'), ['phone']],
];

/** Three browsers side by side share the pictures. */
const jobs = SCENES.filter(([n]) => !only.length || only.some((o) => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1)))))
  .flatMap(([n, who, when, path, act, sizes]) => sizes.flatMap((s) => ['light', 'dark'].map((theme) => ({ n, who, when, path, act, s, theme }))))
  // In the dark only one size each: colours do not depend on the width.
  .filter((j) => j.theme === 'light' || j.s === 'phone' || j.s === 'desktop');
async function worker(k) {
  const b = await browser('tour-' + k);
  while (jobs.length) {
    const j = jobs.shift();
    const title = `${j.n}-${j.s}-${j.theme}`;
    try {
      await b.send('Network.clearBrowserCookies');
      // Every picture from a network of its own, so the limit for requests stays out of it.
      await b.send('Network.setExtraHTTPHeaders', { headers: { 'CF-Connecting-IP': `10.1.${k}.${jobs.length}` } });
      if (j.who) await b.send('Network.setCookie', { name: 'beroea_session', value: j.who, url: process.env.BASE ?? 'http://localhost:5190', httpOnly: true });
      await b.go('/robots.txt', 150);
      await b.evaluate(`localStorage.clear(); sessionStorage.clear(); ${DRAWN ? `localStorage.setItem('beroea.device', '{"size":${DRAWN}}');` : ''} ${j.when ? `localStorage.setItem('beroea.now', '${j.when}')` : ''}`);
      await b.scheme(j.theme);
      await b.size(...SIZES[j.s]);
      b.errors.length = 0;
      await b.go(j.path, 700);
      // Nine browsers at once may need a little longer.
      for (let i = 0; i < 40 && !(await b.evaluate(`!!document.querySelector('#app main') && !document.querySelector('.wait')`)); i++) await sleep(100);
      // On the way up the mountain everyone walks for a moment.
      if (j.path === '/group') await sleep(2700);
      if (j.act) await j.act(b);
      await sleep(300);
      const found = await b.evaluate(LOOK);
      check(title, !found.length && !b.errors.length, [...found.slice(0, 8), ...b.errors.slice(0, 2).map((e) => e.split('\n')[0])].join(' | '));
      await b.shot(title + '.png', { full: !j.act });
    } catch (e) {
      check(title, false, e.message.slice(0, 200));
    }
  }
  b.close();
}
await Promise.all([worker(1), worker(2), worker(3)]);
if (!only.length || only.includes('print')) {
  // On paper: one sheet for each year, also where the browser keeps larger margins than asked for.
  const b = await browser('tour-paper');
  for (const [name, when, margin] of [['from January', '2026-12-20T07:00', 0], ['from another month', '2027-08-20T07:00', 0], ['wide margins', '2026-12-20T07:00', 0.75]]) {
    await b.go('/robots.txt', 150);
    await b.evaluate(`localStorage.clear(); localStorage.setItem('beroea.now', '${when}')`);
    await b.go('/plan/print', 900);
    const { data } = await b.send('Page.printToPDF', margin ? { paperWidth: 8.27, paperHeight: 11.69, marginTop: margin, marginBottom: margin, marginLeft: margin, marginRight: margin } : { preferCSSPageSize: true });
    const pages = Buffer.from(data, 'base64').toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;
    check(`printed plan, ${name}`, pages === 2, `${pages} sheets`);
  }
  b.close();
}
note(`Pictures in ${OUT}`);
done();
