// What people do to an app without meaning any harm, and what goes wrong around it. Nothing of that may
// leave a page that no longer answers. Local server only, with accounts of its own that are deleted again.
//   node scripts/checks/robust.mjs [text] [taps] [odd] [wild] [storage] [answers] [nets] [server]
// Without a name all of them run. The parts do not depend on each other and may run at the same time, each takes
// about a minute at most. SEED repeats a wild run, STEPS sets its length.
import { appendFileSync, mkdirSync } from 'node:fs';
import { browser, client, LOCAL, OUT, PASSWORD, report, sleep } from './cdp.mjs';

if (!LOCAL) throw new Error('Only for the local server');
const { check, note, done } = report();
const NOW = '2027-02-09T06:40';
const wanted = process.argv.slice(2);
const part = async (name, fn) => {
  if (wanted.length && !wanted.includes(name)) return;
  const t = Date.now();
  try {
    await fn();
  } catch (e) {
    check(`${name}: ran to the end`, false, e.message.split('\n')[0]);
  }
  note(`${name}: ${Math.round((Date.now() - t) / 1000)} s`);
};
const dice = () => 1 + Math.floor(Math.random() * 250);
const RUN = Date.now().toString(36);

// ---- People and pages ---------------------------------------------------------------------------------

const people = [];
/** A new account, from a network of its own, so the limits of the parts do not add up. */
async function person(name, invite) {
  const ip = `10.${dice()}.${dice()}.${dice()}`;
  const c = client();
  const p = { name, ip, call: (method, path, body, headers = {}) => c.call(method, path, body, { 'CF-Connecting-IP': ip, ...headers }), get cookie() { return c.cookie; } };
  const r = await p.call('POST', 'auth/register', { email: `robust-${RUN}-${people.length}-${process.pid}@example.com`, name, password: PASSWORD, consent: true, tz: 'Europe/Berlin', invite });
  if (!c.cookie) throw new Error(`No account for ${name}: ${r.status} ${r.text}`);
  people.push(p);
  return p;
}
async function group(owner, name, ...others) {
  const id = (await owner.call('POST', 'groups', { name })).json.group;
  const g = (await owner.call('GET', 'state')).json.groups.find((x) => x.id === id);
  for (const o of others) await o.call('POST', `invites/${g.invite}`);
  return g;
}

/** What a page may complain about: answers with an error are part of what is tried here. */
const harmless = (e) => /Failed to load resource|WebSocket connection|net::ERR_|Channel not reached/.test(e);
async function open(name, p, { now = NOW, size = [390, 780] } = {}) {
  const b = await browser(`robust-${name}`, { cookie: p?.cookie, now });
  if (p) await b.send('Network.setExtraHTTPHeaders', { headers: { 'CF-Connecting-IP': p.ip } });
  await b.size(...size);
  // Pages of others stay closed: links to them only count.
  await b.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `addEventListener('click', (e) => { const l = e.target.closest?.('a[target=_blank], a[href^="intent:"], a[href^="mailto:"], a[download]'); if (l) e.preventDefault(); }, true); window.open = () => null;
      addEventListener('unhandledrejection', (e) => console.error('Unhandled: ' + (e.reason?.stack ?? e.reason)));`,
  });
  return b;
}
const trouble = (b) => b.errors.filter((e) => !harmless(e));

/** Runs something in the page, but does not wait for ever. */
async function within(b, expression, ms = 3000) {
  let timer;
  const late = new Promise((r) => (timer = setTimeout(() => r('FROZEN'), ms)));
  const v = await Promise.race([b.evaluate(expression).catch((e) => 'ERROR ' + e.message.split('\n')[0]), late]);
  clearTimeout(timer);
  return v;
}
/** Something to see, wide enough for the screen, and no complaint. */
async function healthy(b, what, { wide = false } = {}) {
  const s = await within(b, `(() => { const t = document.getElementById('app')?.innerText.trim() ?? ''; return { text: t.length, start: t.slice(0, 60), over: document.documentElement.scrollWidth - innerWidth }; })()`);
  const bad = trouble(b);
  const ok = typeof s === 'object' && s.text > 20 && !bad.length && (wide || s.over <= 0);
  if (!ok) {
    const shot = `robust-${what.replace(/\W+/g, '-').slice(0, 50)}.png`;
    if (s !== 'FROZEN') await b.shot(shot).catch(() => {});
    check(what, false, `${typeof s === 'object' ? `${s.text} letters, ${s.over} px too wide, "${s.start.replace(/\s+/g, ' ')}"` : s} ${bad.slice(0, 2).join(' | ').slice(0, 420)}`);
  }
  b.errors.length = 0;
  return ok;
}
/** The menu still leads somewhere. */
async function answers(b, what) {
  await b.evaluate(`document.querySelector('dialog[open] [aria-label="Schließen"]')?.click()`);
  await sleep(350);
  for (const [name, path] of [['Plan', '/plan'], ['Heute', '/']]) {
    await b.click('nav a', name, { wait: 250 }).catch(() => {});
    const at = await within(b, 'location.pathname');
    if (at !== path) return check(what, false, `after a tap on "${name}" at ${at}`);
  }
  return healthy(b, what);
}

// ---- Text fields --------------------------------------------------------------------------------------

const FAMILY = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}';
const ODD = {
  'only spaces': '     ',
  'forty wide letters': 'W'.repeat(40),
  'a long word': 'Donaudampfschifffahrtsgesellschaftskapitänsmütze'.repeat(3),
  'emoji': FAMILY.repeat(8),
  'half an emoji': 'a\ud83d',
  'letters with many marks': 'Z\u0351\u036b\u0343\u036a\u0302\u036b\u033d'.repeat(12),
  'right to left': '\u202Eשלום עולם مرحبا بالعالم',
  'invisible letters': '\u200b\u200b\ufeff\u2060',
  'markup': '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>',
  'templates': '{{7*7}} ${7*7} {@html 1} %s %00 %E0%A4%A',
  'database': `Robert'); DROP TABLE users;--`,
  'brackets': '((([[[{{{***+++???\\\\\\',
  'names of objects': '__proto__',
  'constructor': 'constructor',
  'numbers': '-1.5e309',
  'lines and tabs': 'eins\nzwei\tdrei\r\nvier',
  'many spaces': '1' + ' '.repeat(3000) + '1a2b',
  'a whole page': 'Lorem ipsum 12,3 dolor. '.repeat(4000),
};
/** Types into a field as if pasted and says how long the page was busy with it. */
async function paste(b, selector, text) {
  const found = await b.evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length); if (!el) return false; el.focus(); el.select?.(); return true; })()`);
  if (!found) throw new Error('No field ' + selector);
  await b.send('Input.insertText', { text: '' }).catch(() => {});
  const t = Date.now();
  const typed = b.send('Input.insertText', { text });
  const r = await Promise.race([typed.then(() => 0), sleep(4000).then(() => 'FROZEN')]);
  if (r === 'FROZEN' || (await within(b, '1')) !== 1) return 'FROZEN';
  await within(b, 'new Promise((r) => requestAnimationFrame(() => setTimeout(r)))');
  return Date.now() - t;
}

await part('text', async () => {
  const [anna, ben] = [await person('Anna'), await person('Ben')];
  const g = await group(anna, 'Probe', ben);
  const b = await open('text', anna);
  let ok = 0;
  let slowest = [0, ''];
  const all = async (where, selector, after = async () => {}) => {
    for (const [name, text] of Object.entries(ODD)) {
      const ms = await paste(b, selector, text);
      if (ms === 'FROZEN') {
        check(`${where}: ${name}`, false, 'the page froze');
        throw new Error(`${where}: frozen by ${name}`);
      }
      if (ms > slowest[0]) slowest = [ms, `${where}, ${name}`];
      await after(name, text);
      if (await healthy(b, `${where}: ${name}`)) ok++;
    }
  };
  const enter = async () => (await b.key('Enter', 'Enter', 13));

  await b.go('/plan');
  await b.click('[aria-label="Eine Stelle suchen"]');
  await all('search in the plan', 'input[type=search]', enter);

  await b.go('/');
  await b.evaluate(`history.pushState({ internal: true, sheet: { kind: 'own' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`);
  await sleep(400);
  await all('search for a book', 'dialog input[type=search]');
  await b.click('dialog button.link', 'Etwas anderes');
  await all('title of another book', 'dialog input[type=text]');
  for (const n of ['0', '-3', '1.5', '1e9', '99999999999999999999', '', 'e', '10']) {
    await paste(b, 'dialog input[type=number]', n);
    await b.click('dialog button.main', undefined, { wait: 120 });
    await healthy(b, `chapters: "${n}"`);
    if (!(await b.evaluate(`!!document.querySelector('dialog[open]')`))) break;
  }
  check('another book: only a sensible number is taken', await b.evaluate(`(() => { const s = JSON.parse(localStorage['beroea.state']); const o = s.own.at(-1); return !!o && Number.isInteger(o.total) && o.total >= 1 && o.total <= 1500; })()`), await b.evaluate(`JSON.stringify(JSON.parse(localStorage['beroea.state']).own.map((o) => o.total))`));

  await b.go('/settings');
  await all('own name', 'input[autocomplete=given-name]', async () => {
    await b.evaluate('document.activeElement.blur()');
    await sleep(140);
  });
  const shown = (await anna.call('GET', 'state')).json.me.name;
  check('a name is never empty or longer than 40 letters', shown.trim().length > 0 && shown.length <= 40, JSON.stringify(shown));
  await b.evaluate(`history.pushState({ internal: true, sheet: { kind: 'color' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`);
  await sleep(400);
  await all('colour code', 'dialog input[type=text]');

  await b.go('/');
  await b.evaluate(`history.pushState({ internal: true, sheet: { kind: 'new-group' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`);
  await sleep(400);
  await all('name of a group', 'dialog input[type=text]');
  for (const kind of ['email', 'password', 'delete']) {
    await b.go('/settings', 700);
    await b.evaluate(`history.pushState({ internal: true, sheet: { kind: '${kind}' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`);
    await sleep(400);
    await all(`sheet "${kind}"`, 'dialog .field input');
  }

  // Everything as wide as it can be, on a small phone.
  await ben.call('PATCH', 'me', { name: 'W'.repeat(40) });
  await anna.call('PATCH', 'me', { name: FAMILY.repeat(3) });
  await anna.call('PATCH', `groups/${g.id}`, { name: 'M'.repeat(60) });
  await anna.call('POST', 'groups', { name: 'Donaudampfschifffahrtsgesellschaft' });
  await anna.call('POST', 'sync', { own: [{ id: 'robust-book', title: 'Q'.repeat(80), book: null, total: 1500, read: 1499, active: 1, deleted: 0, created: Date.now(), finished: null, at: Date.now() }] });
  await ben.call('POST', 'reading', { label: 'W'.repeat(80), minutes: 20 });
  for (const [w, h] of [[320, 568], [240, 400], [740, 340], [1280, 700]]) {
    await b.size(w, h);
    for (const path of ['/', '/plan', '/group', '/review', '/settings', `/invite/${g.invite}`]) {
      await b.go(path, 650);
      // Below 320 pixels only the content has to stay reachable.
      if (await healthy(b, `longest names, ${path.slice(0, 8)} at ${w} × ${h}`, { wide: w < 320 })) ok++;
      if (w === 320 && ['/', '/group'].includes(path)) await b.shot(`robust-long${path.replace('/', '-')}.png`);
    }
  }
  await b.pretend('2027-02-20T10:00');
  await b.size(320, 568);
  await b.go('/', 700);
  if (await healthy(b, 'longest title of a book in the free time')) ok++;
  await b.shot('robust-long-free.png');
  check('nothing typed was run as code', (await b.evaluate('window.hacked')) === undefined);

  // Without an account.
  await b.send('Network.clearBrowserCookies');
  await b.go('/register', 400);
  await b.evaluate('localStorage.clear()');
  await b.go('/register');
  await all('registration, name', 'input[autocomplete=given-name]');
  await all('registration, e-mail', 'input[type=email]');
  await b.click('[role=radio]', 'Passwort');
  await all('registration, password', '#pw', enter);
  await b.go('/login');
  await paste(b, 'input[type=email]', `nobody-${RUN}@example.com`);
  await b.click('.btn', 'Code per E-Mail', { wait: 900 });
  await all('code', '.code input', enter);
  note(`text: ${ok} pages and entries fine, slowest answer ${slowest[0]} ms (${slowest[1]})`);
  check('no entry keeps the page busy for long', slowest[0] < 700, `${slowest[0]} ms: ${slowest[1]}`);
  b.close();
});

// ---- Impatient fingers --------------------------------------------------------------------------------

await part('taps', async () => {
  const [anna, ben] = [await person('Anna'), await person('Ben')];
  const g = await group(anna, 'Probe', ben);
  const b = await open('taps', anna);
  /** Several taps on the same spot, faster than the page can answer. */
  const hammer = async (selector, text, times = 2, gap = 0) => {
    const p = await b.point(selector, text);
    if (!p) throw new Error(`Nothing to tap: ${selector} ${text ?? ''}`);
    const [x, y] = p;
    for (let i = 0; i < times; i++) {
      await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
      if (gap) await sleep(gap);
    }
    await sleep(500);
  };
  const path = () => b.evaluate('location.pathname');
  const sheet = () => b.evaluate(`!!document.querySelector('dialog[open]')`);

  /** From "Heute" to the plan to the sheet of a reading, so one step back too many is noticed. */
  const reading = async () => {
    await b.go('/', 700);
    await b.click('nav a', 'Plan');
    await b.click('.month li .row');
    if (!(await sheet())) throw new Error('The sheet of a reading did not open');
  };
  const stays = async (what) => check(what, (await path()) === '/plan' && !(await sheet()), `${await path()}, ${(await sheet()) ? 'a sheet is open' : 'no sheet'}`);
  await reading();
  await hammer('dialog [aria-label="Schließen"]', undefined, 2);
  await stays('closing twice at once stays on the page');
  await reading();
  await hammer('dialog [aria-label="Schließen"]', undefined, 2, 130);
  await stays('closing with a double tap opens nothing behind it');
  await reading();
  await Promise.all([b.key('Escape', 'Escape', 27), b.key('Escape', 'Escape', 27), b.key('Escape', 'Escape', 27)]);
  await sleep(400);
  await stays('Escape three times stays on the page');
  await reading();
  await hammer('dialog button', 'Gelesen', 3, 60);
  await stays('ticking three times in a sheet stays on the page');
  await healthy(b, 'after hurried sheets');
  await b.go('/', 700);
  await b.click('nav a', 'Plan');
  await b.evaluate(`document.querySelector('a[href="/quiz/23"]')?.click() ?? (history.pushState({ internal: true }, '', '/quiz/23'), dispatchEvent(new PopStateEvent('popstate')))`);
  await sleep(900);
  await b.evaluate(`(() => { const x = document.querySelector('.room [aria-label*="chließen"], .room [aria-label*="eenden"], .room button.icon'); x.click(); x.click(); })()`);
  await sleep(600);
  await stays('leaving the quiz twice goes back one page');
  // Everything tapped twice, as some people do.
  await b.go('/', 700);
  await hammer('.acts button', 'Gelesen', 2, 120);
  check('"Gelesen" with a double tap opens nothing that came in its place', (await path()) === '/' && !(await sheet()) && (await b.text()).includes('Für heute fertig'), await path());
  await b.pretend('2027-02-20T10:00');
  await anna.call('POST', 'sync', { own: [{ id: 'robust-own', title: 'Ruth', book: 7, total: 4, read: 0, active: 1, deleted: 0, created: Date.now(), finished: null, at: Date.now() }] });
  await b.go('/', 900);
  await hammer('.acts button', 'Gelesen', 2, 120);
  await sleep(500);
  check('and counts one chapter of a book', (await anna.call('GET', 'state')).json.own.find((o) => o.id === 'robust-own')?.read === 1);
  await b.pretend(NOW);

  await b.go('/', 700);
  await b.click('nav a', 'Plan');
  await b.evaluate(`document.querySelector('.month li .tick').scrollIntoView({ block: 'center' })`);
  const before = await b.evaluate(`document.querySelector('.month li .tick').getAttribute('aria-checked')`);
  await hammer('.month li .tick', undefined, 21);
  await sleep(900);
  const after = await b.evaluate(`document.querySelector('.month li .tick').getAttribute('aria-checked')`);
  check('21 taps on a tick count as 21', before !== after, `${before} → ${after}`);
  const day = 15;
  const stored = (await anna.call('GET', 'state')).json.ticks.find((t) => t[0] === day);
  check('and the server knows the last one', String(stored?.[1] === 1) === after, JSON.stringify(stored));
  await hammer('[aria-label="Monat vor"]', undefined, 40);
  check('40 taps on the next month end at the last one', (await b.evaluate(`document.querySelector('[aria-label="Monat vor"]').disabled`)) && (await b.evaluate(`document.querySelectorAll('.month ul:last-of-type li').length`)) === 15);
  await healthy(b, 'after hurried months');
  for (let i = 0; i < 60; i++) await b.evaluate(`document.querySelectorAll('nav a.tab')[${i % 4}].click()`);
  await sleep(500);
  await healthy(b, 'after 60 changes of the page');
  for (let i = 0; i < 25; i++) await b.evaluate(i % 3 ? 'history.back()' : 'history.forward()');
  await sleep(700);
  await healthy(b, 'after going back and forth');

  // Sending twice.
  await b.go('/group', 900);
  await b.evaluate(`history.pushState({ internal: true, sheet: { kind: 'new-group' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`);
  await sleep(400);
  await b.type('dialog input[type=text]', 'Doppelt');
  await b.evaluate(`(() => { const f = document.querySelector('dialog form'); f.requestSubmit(); f.requestSubmit(); f.requestSubmit(); })()`);
  await sleep(1300);
  const groups = (await anna.call('GET', 'state')).json.groups.filter((x) => x.name === 'Doppelt').length;
  check('a group sent three times is founded once', groups === 1, String(groups));
  await answers(b, 'after founding a group in a hurry');

  // What is on the screen goes away on the server.
  await b.go('/group', 900);
  const openMember = `history.pushState({ internal: true, sheet: { kind: 'member', group: '${g.id}', user: '${(await ben.call('GET', 'state')).json.me.id}' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`;
  await b.evaluate(openMember);
  await sleep(500);
  check('the sheet of a friend opens', await sheet());
  await ben.call('POST', `groups/${g.id}/leave`);
  await sleep(1300);
  check('the friend leaves: the sheet closes by itself', !(await sheet()) && (await path()) === '/group', await path());
  await healthy(b, 'after a friend left');
  await b.evaluate(openMember);
  await sleep(500);
  await healthy(b, 'sheet of somebody who is gone');
  await b.evaluate(`history.pushState({ internal: true, sheet: { kind: 'group', group: 'gone' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`);
  await sleep(500);
  await healthy(b, 'sheet of a group that is gone');

  // Files that are no pictures.
  await b.go('/settings', 800);
  const files = {
    'an empty file': `new File([], 'a.png', { type: 'image/png' })`,
    'a text called picture': `new File(['hello'], 'a.jpg', { type: 'image/jpeg' })`,
    'a drawing without a size': `new File(['<svg xmlns="http://www.w3.org/2000/svg"><circle r="9"/></svg>'], 'a.svg', { type: 'image/svg+xml' })`,
    'half a picture': `new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82])], 'a.png', { type: 'image/png' })`,
    'one pixel': `new File([await (async () => { const c = document.createElement('canvas'); c.width = c.height = 1; return new Promise((r) => c.toBlob(r)); })()], 'a.png', { type: 'image/png' })`,
    'a very long strip': `new File([await (async () => { const c = document.createElement('canvas'); c.width = 12000; c.height = 3; c.getContext('2d').fillRect(0, 0, 9, 9); return new Promise((r) => c.toBlob(r)); })()], 'a.png', { type: 'image/png' })`,
  };
  for (const [name, file] of Object.entries(files)) {
    await b.evaluate(`(async () => { const d = new DataTransfer(); d.items.add(${file}); const i = document.querySelector('input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await sleep(700);
    if (await sheet()) {
      const put = await b.point('dialog button.main');
      if (put) await hammer('dialog button.main', undefined, 2);
      await sleep(400);
    }
    await healthy(b, `picture: ${name}`);
    await b.evaluate(`document.querySelector('dialog[open] [aria-label="Schließen"]')?.click()`);
    await sleep(300);
  }
  check('still on the settings', (await path()) === '/settings', await path());

  // The account ends somewhere else while the page is open.
  await b.go('/plan', 900);
  await anna.call('POST', 'auth/logout', {});
  await sleep(900);
  await b.evaluate(`document.querySelector('.month li .tick')?.click()`);
  await sleep(900);
  await healthy(b, 'signed out elsewhere');
  b.close();
});

// ---- Addresses, clocks, translators ---------------------------------------------------------------------

await part('odd', async () => {
  const anna = await person('Anna');
  const b = await open('odd', anna);
  await b.go('/', 900);
  for (const path of [
    '/quiz/abc', '/quiz/-1', '/quiz/360', '/quiz/1.5', '/quiz/1e2', '/quiz/', '/plan?month=999', '/plan?month=-5', '/plan?month=abc', '/plan?month=1.5', '/plan?month=', '/?read=abc', '/?read=99999',
    '/?read=', '/?read=1.5', '/invite/%E0%A4%A', '/invite/' + 'x'.repeat(3000), '/invite/../../x', '/nothing/here', '//', '/plan/', '/PLAN', '/confirm', '/confirm#wrong', '/reset-password#', '/%00', '/group?x=' + 'y'.repeat(5000), '/#%%%', '/settings#%E0%A4%A', '/settings#"]',
  ]) {
    await b.go(path, 420);
    await healthy(b, `address ${path.slice(0, 40)}`);
  }
  await b.go('/', 600);
  await answers(b, 'after all these addresses');

  for (const when of ['1970-01-01T00:00', '1999-12-31T23:59', '2027-02-28T23:59', '2028-02-29T12:00', '2099-06-15T12:00', '2150-01-01T00:00']) {
    await b.pretend(when);
    for (const path of ['/', '/plan', '/group', '/review', '/settings']) {
      await b.go(path, 380);
      await healthy(b, `a clock that says ${when}, ${path}`);
    }
  }
  await b.pretend(NOW);

  // The browser's translator puts every text into elements of its own.
  await b.go('/', 800);
  await b.evaluate(`(() => {
    window.translate_ = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const all = []; while (w.nextNode()) if (w.currentNode.data.trim() && w.currentNode.parentNode.tagName !== 'FONT') all.push(w.currentNode);
      for (const t of all) { const o = document.createElement('font'); const i = document.createElement('font'); i.textContent = t.data + ' (en)'; o.append(i); t.replaceWith(o); } };
    translate_();
    new MutationObserver(() => { clearTimeout(window.tt); window.tt = setTimeout(translate_, 60); }).observe(document.body, { childList: true, subtree: true });
  })()`);
  await sleep(200);
  for (const tab of [1, 2, 3, 0, 1]) {
    await b.evaluate(`document.querySelectorAll('nav a.tab')[${tab}].click()`);
    await sleep(350);
    await healthy(b, `translated by the browser, page ${tab}`, { wide: true });
  }
  await b.evaluate(`document.querySelector('.month li .tick').click()`);
  await sleep(200);
  for (let i = 0; i < 4; i++) await b.evaluate(`document.querySelector('[aria-label="Monat vor"]').click()`), await sleep(200);
  await healthy(b, 'translated by the browser, months', { wide: true });
  check('a translated page keeps one list of readings', (await b.evaluate(`document.querySelectorAll('.month ul').length`)) === 1, String(await b.evaluate(`document.querySelectorAll('.month ul').length`)));
  await answers(b, 'translated by the browser, still answers');
  b.close();
});

// ---- Wild tapping -------------------------------------------------------------------------------------

await part('wild', async () => {
  const seed = Number(process.env.SEED ?? Math.floor(Math.random() * 1e6));
  const steps = Number(process.env.STEPS ?? 420);
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const any = (list) => list[Math.floor(rnd() * list.length)];
  const [anna, ben] = [await person('Anna'), await person('Ben')];
  await group(anna, 'Probe', ben);
  const b = await open('wild', anna);
  await b.go('/', 900);
  const trail = [];
  const log = `${OUT}/robust-wild-${seed}.txt`;
  mkdirSync(OUT, { recursive: true });
  let failed = 0;
  let offline = false;
  for (let i = 0; i < steps && failed < 3; i++) {
    const roll = rnd();
    let did;
    if (roll < 0.72) {
      // Anywhere on something that can be tapped, now and then twice, now and then next to it.
      const p = await within(b, `(() => {
        const top = document.querySelector('dialog[open]') ?? document;
        const all = [...top.querySelectorAll('a, button, input, select, [role=radio], [role=slider], [tabindex="0"], summary, label')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !/Abmelden/.test(e.textContent); });
        const e = all[Math.floor(${rnd()} * all.length)];
        if (!e) return null;
        e.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = e.getBoundingClientRect();
        return { x: r.x + r.width * ${rnd()}, y: r.y + r.height * ${rnd()}, what: (e.ariaLabel ?? e.textContent ?? e.tagName).trim().slice(0, 30) };
      })()`);
      if (p && typeof p === 'object') {
        did = `tap "${p.what}"`;
        for (let n = rnd() < 0.2 ? 3 : 1; n; n--) {
          await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 });
          if (rnd() < 0.03) await sleep(1200);
          await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x + (rnd() < 0.1 ? 60 * rnd() : 0), y: p.y + (rnd() < 0.1 ? 200 * rnd() : 0), button: 'left', clickCount: 1 });
        }
      } else did = `nothing to tap (${p})`;
    } else if (roll < 0.82) {
      const text = any(['Hallo', '1', 'römer 8', 'W'.repeat(50), FAMILY, '<b>', '   ', '#0a7', '-5']);
      did = `type "${text.slice(0, 12)}"`;
      await b.send('Input.insertText', { text });
    } else if (roll < 0.9) {
      const [key, vk] = any([['Escape', 27], ['Enter', 13], ['Tab', 9], ['Backspace', 8], ['ArrowDown', 40], ['ArrowRight', 39], [' ', 32], ['End', 35]]);
      did = `key ${key}`;
      await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: vk, ...(key === 'Enter' ? { text: '\r' } : {}) });
      await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: vk });
    } else if (roll < 0.95) {
      did = any(['back', 'back', 'forward']);
      // Not out of the app: before its first page there is nothing.
      await within(b, did === 'back' ? 'history.state?.internal && history.back()' : 'history.forward()');
    } else if (roll < 0.965) {
      offline = !offline;
      did = offline ? 'no connection' : 'connection back';
      await b.send('Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    } else if (roll < 0.98) {
      const size = any([[320, 568], [390, 780], [740, 340], [1280, 760]]);
      did = `screen ${size.join(' × ')}`;
      await b.size(...size);
    } else if (roll < 0.99) {
      did = 'the friend reads';
      void ben.call(rnd() < 0.5 ? 'POST' : 'DELETE', 'reading', { day: 23 });
    } else if (!offline) {
      did = 'reload';
      await b.send('Page.reload');
      // A question that meets the page while it is being replaced is never answered, so it is asked again.
      const from = Date.now();
      do await sleep(250);
      while ((await within(b, `document.readyState === 'complete' && document.getElementById('app').innerText.length > 60`, 700)) !== true && Date.now() - from < 12_000);
      if (Date.now() - from > 3000) note(`wild tapping, step ${i}: the page was back after ${Date.now() - from} ms`);
    } else did = 'wait';
    trail.push(did);
    appendFileSync(log, `${i} ${did}\n`);
    await sleep(25);
    if (i % 6 === 5) {
      const ok = await healthy(b, `wild tapping, seed ${seed}, step ${i}: … ${trail.slice(-7).join(', ')}`);
      if (!ok) failed++;
      // Whoever has signed out or deleted the account by accident comes back.
      if ((await within(b, `document.querySelector('nav a.tab') ? 1 : 0`)) === 0 && !offline && /^\/(login|register|$)/.test(String(await within(b, 'location.pathname')))) {
        await b.send('Network.setCookie', { name: 'beroea_session', value: anna.cookie, url: 'http://localhost:5190', httpOnly: true });
        await b.go('/', 700);
      }
    }
  }
  await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await b.size(390, 780);
  await b.go('/', 900);
  if (!failed) check(`wild tapping: ${trail.length} steps`, true, `seed ${seed}`);
  await answers(b, 'after wild tapping');
  b.close();
});

// ---- Broken surroundings --------------------------------------------------------------------------------

/** Somebody in a group who has read two days, with the page open. */
async function reader(name) {
  const [anna, ben] = [await person('Anna'), await person('Ben')];
  const g = await group(anna, 'Probe', ben);
  await anna.call('POST', 'sync', { ticks: [[0, 1, Date.now() - 5000, '2027-01-01'], [16, 1, Date.now() - 4000, '2027-02-02']] });
  const b = await open(name, anna);
  await b.go('/', 900);
  return { anna, ben, g, b };
}
const ticksOf = async (p) => {
  let r = await p.call('GET', 'state');
  // Opening the page very often in a minute reaches the limit for one network.
  for (let i = 0; i < 14 && r.status === 429; i++) {
    await sleep(5000);
    r = await p.call('GET', 'state');
  }
  return r.json.ticks.filter((t) => t[1]).length;
};
const showSheet = (b, sheet) => b.evaluate(`history.pushState({ internal: true, sheet: ${JSON.stringify(sheet)} }, ''); dispatchEvent(new PopStateEvent('popstate'))`);

await part('storage', async () => {
  const { anna, b } = await reader('storage');
  const good = JSON.parse(await b.evaluate(`localStorage['beroea.state']`));
  const without = (k, v) => JSON.stringify({ ...good, [k]: v });
  let fine = 0;

  // What the browser has kept is damaged. The page must open all the same, and show the truth in the end.
  const damaged = {
    'beroea.state': ['null', '{}', '[]', '7', '"x"', '{"me":{}}', '{"me":7}', JSON.stringify(good).slice(0, 300), without('groups', null), without('ticks', null), without('ticks', [null, 5]), without('prefs', null), without('prefs', { start: 'x', hints: null }), without('own', [null]), without('own', {}), without('quiz', 'x'), without('groups', [{ id: 'x' }]), without('groups', [{ id: 'x', name: 'x', members: [null] }]), without('me', { id: 'x' }), without('reading', { until: 'x' })],
    'beroea.outbox': ['[]', '7', '{"ticks":null}', '{"ticks":[null]}', '{"ticks":{}}', '{"prefs":5}', '{"prefs":{}}', '{"own":[null]}', '{"quiz":[5]}'],
    'beroea.device': ['null', '7', '[]', '{"recent":null}', '{"recent":"x"}', '{"theme":7,"motion":"x"}', '{"theme":null}', '{"size":"x"}', '{"size":7}', '{"size":1e9}', '{"size":null}'],
    'beroea.watchwords': ['null', '7', '[]', '{"2027-02-09":null}', '{"2027-02-09":[1]}', '{"2027-02-09":"x"}'],
  };
  for (const [key, values] of Object.entries(damaged)) {
    for (const [i, value] of values.entries()) {
      // Written on the way out, so the running page does not repair it.
      await b.send('Page.navigate', { url: 'http://localhost:5190/robots.txt' });
      await sleep(90);
      await b.evaluate(`(() => { localStorage.setItem('beroea.state', ${JSON.stringify(JSON.stringify(good))}); localStorage.removeItem('beroea.outbox'); localStorage.removeItem('beroea.device'); localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)}); })()`);
      b.errors.length = 0;
      await b.go('/', 520);
      const t = await b.text().catch(() => '');
      const ok = (await healthy(b, `${key} damaged (${i}): ${value.slice(0, 40)}`)) && t.includes('Hiob 1–5');
      if (ok) fine++;
      else if (!t.includes('Hiob 1–5')) check(`${key} damaged (${i}): shows today`, false, t.slice(0, 80).replace(/\s+/g, ' '));
    }
  }
  check('ticks survive damaged storage', (await ticksOf(anna)) === 2);
  // The same for a code that was asked for, on the page where it is typed in.
  const out = await open('storage-code');
  const code = { email: 'x@example.com', mode: 'login', name: '', tickets: ['x'], at: Date.now() };
  for (const value of ['null', '7', '[]', '{}', '"x"', ...[{ tickets: null }, { tickets: [] }, { tickets: [null] }, { tickets: { a: 1 } }, { at: 'x' }, { at: 1e300 }, { email: 7 }, { mode: 7 }, { name: {} }, {}].map((v) => JSON.stringify({ ...code, ...v }))]) {
    await out.go('/robots.txt', 90);
    await out.evaluate(`localStorage.setItem('beroea.code', ${JSON.stringify(value)})`);
    out.errors.length = 0;
    await out.go('/login', 420);
    if (await healthy(out, `beroea.code damaged: ${value.slice(0, 80)}`)) fine++;
  }
  out.close();

  // A tick that was still waiting to be sent, while the rest is damaged: it must arrive all the same.
  const leave = async (state, outbox) => {
    await b.send('Page.navigate', { url: 'http://localhost:5190/robots.txt' });
    await sleep(120);
    await b.evaluate(`(() => { localStorage.setItem('beroea.state', ${JSON.stringify(state)}); localStorage.setItem('beroea.outbox', ${JSON.stringify(JSON.stringify(outbox))}); })()`);
    await b.go('/', 1300);
  };
  const waiting = (day) => [day, 1, Date.now(), '2027-02-05'];
  await leave(JSON.stringify(good), { ticks: [waiting(17), null, [5]], own: 'x', quiz: null, prefs: 3, user: good.me.id });
  check('a waiting tick arrives after the page was closed', (await ticksOf(anna)) === 3, String(await ticksOf(anna)));
  await leave('{"me":', { ticks: [waiting(18)], own: [], quiz: [], prefs: null, user: good.me.id });
  check('a waiting tick arrives although the state is damaged', (await ticksOf(anna)) === 4, String(await ticksOf(anna)));
  await leave('{}', { ticks: [waiting(19)], own: [], quiz: [], prefs: null, user: 'somebody-else' });
  check('a waiting tick of somebody else is not taken over', (await ticksOf(anna)) === 4, String(await ticksOf(anna)));

  // Storage forbidden or full.
  const forbid = async (name, source) => {
    const { identifier } = await b.send('Page.addScriptToEvaluateOnNewDocument', { source });
    for (const path of ['/', '/plan', '/group', '/settings', '/review']) {
      await b.go(path, 600);
      if (await healthy(b, `${name}, ${path}`)) fine++;
    }
    await b.evaluate(`document.querySelectorAll('nav a.tab')[1]?.click()`);
    await sleep(300);
    const before = await ticksOf(anna);
    await b.evaluate(`document.querySelector('.month li .tick[aria-checked=false]')?.click()`);
    await sleep(900);
    check(`${name}: a tick reaches the server`, (await ticksOf(anna)) === before + 1, `${before} → ${await ticksOf(anna)}`);
    await answers(b, `${name}, after a tick`);
    await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  };
  await forbid('storage full', `Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };`);
  await forbid('storage forbidden', `for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('denied', 'SecurityError'); } });`);

  note(`storage: ${fine} pages fine`);
  b.close();
});

// The server answers nonsense, or not at all.
await part('answers', async () => {
  const { anna, b } = await reader('answers');
  let fine = 0;
  let answer = null;
  b.on('Fetch.requestPaused', async ({ requestId, request }) => {
    const a = answer?.(request);
    if (!a) return void b.send('Fetch.continueRequest', { requestId }).catch(() => {});
    if (a.wait) await sleep(a.wait);
    if (a.fail) return void b.send('Fetch.failRequest', { requestId, errorReason: a.fail }).catch(() => {});
    b.send('Fetch.fulfillRequest', { requestId, responseCode: a.status ?? 200, responseHeaders: [{ name: 'Content-Type', value: a.type ?? 'application/json' }], body: Buffer.from(a.body ?? '').toString('base64') }).catch(() => {});
  });
  await b.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] });
  const nonsense = {
    'error 500': { status: 500, body: '{"error":"internal"}' },
    'a page instead of data': { type: 'text/html', body: '<html>Bitte im WLAN anmelden</html>' },
    'an error page': { status: 502, type: 'text/html', body: '<html>Bad gateway</html>' },
    'null': { body: 'null' },
    'an empty object': { body: '{}' },
    'a list': { body: '[]' },
    'half an answer': { body: '{"me":{"id":' },
    'too many requests': { status: 429, body: '{"error":"rate-limited"}' },
    'a broken connection': { fail: 'ConnectionReset' },
    'a state without its parts': { body: '{"me":{"id":"x"}}' },
  };
  for (const [name, a] of Object.entries(nonsense)) {
    answer = null;
    await b.go('/', 650);
    b.errors.length = 0;
    answer = () => a;
    await b.evaluate(`document.querySelectorAll('nav a.tab')[1].click()`);
    await sleep(150);
    // Something for every kind of request: a tick, a reading, a setting, a group.
    await b.evaluate(`document.querySelector('.month li .tick').click()`);
    await b.go('/settings', 600);
    if (await healthy(b, `${name}: opens`)) fine++;
    const signedIn = await b.evaluate(`!!document.querySelector('nav a.tab')`);
    check(`${name}: nobody is signed out by it`, signedIn);
    if (signedIn) {
      await b.type('input[autocomplete=given-name]', 'Anna B');
      await b.evaluate('document.activeElement.blur()');
      await b.evaluate(`[...document.querySelectorAll('.set button, .set input')].slice(0, 6).forEach((e) => e.click())`);
      await sleep(250);
      await b.evaluate(`history.pushState({ internal: true, sheet: { kind: 'new-group' } }, ''); dispatchEvent(new PopStateEvent('popstate'))`);
      await sleep(300);
      if (await b.evaluate(`!!document.querySelector('dialog form')`)) {
        await b.type('dialog input[type=text]', 'Neu');
        await b.evaluate(`document.querySelector('dialog form').requestSubmit()`);
        await sleep(300);
      }
      if (await healthy(b, `${name}: after changing things`)) fine++;
    }
    answer = null;
    await b.go('/', 900);
    await answers(b, `${name}: works again afterwards`);
    await sleep(1200);
    const ticked = (await anna.call('GET', 'state')).json;
    const local = await b.evaluate(`[...JSON.parse(localStorage['beroea.state']).ticks].filter((t) => t[1]).length`);
    check(`${name}: no tick is lost`, ticked.ticks.filter((t) => t[1]).length === local, `${ticked.ticks.filter((t) => t[1]).length} on the server, ${local} here`);
  }
  await b.send('Fetch.disable');
  note(`answers: ${fine} pages fine`);
  b.close();
});

// Should something break after all: is there still a way on?
await part('nets', async () => {
  const { anna, ben, g, b } = await reader('nets');
  const says = (text) => b.evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);
  /** Lets a function of the browser fail when it is called for something that only one part of the app has. */
  const failing = (what, when) => `(() => { const real = ${what}; window.mend = () => (${what} = real); ${what} = function (...a) { if (${when}) throw new Error('Broken on purpose'); return real.apply(this, a); }; })()`;

  // One page cannot be drawn: only the page of the group sorts people.
  await b.go('/', 800);
  await b.evaluate(failing('Array.prototype.sort', 'this[0]?.role'));
  await b.evaluate(`document.querySelectorAll('nav a.tab')[2].click()`);
  await sleep(400);
  check('a page that breaks says so', await says('Diese Seite lässt sich gerade nicht anzeigen'));
  await b.shot('robust-broken-page.png');
  check('and keeps its menu', await b.evaluate(`document.querySelectorAll('nav a.tab').length === 5`));
  await b.evaluate('mend()');
  await b.evaluate(`document.querySelectorAll('nav a.tab')[4].click()`);
  await sleep(400);
  check('the next page works again', (await says('Deine Farbe')) && !(await says('Das hat nicht geklappt')));
  b.errors.length = 0;

  // A sheet cannot be drawn.
  await b.go('/group', 900);
  await b.evaluate(failing('Date.prototype.toLocaleDateString', 'true'));
  await showSheet(b, { kind: 'member', group: g.id, user: (await ben.call('GET', 'state')).json.me.id });
  await sleep(700);
  check('a sheet that breaks goes away again', (await says('Das ließ sich nicht öffnen')) && !(await b.evaluate(`!!document.querySelector('dialog[open]')`)));
  await b.evaluate('mend()');
  b.errors.length = 0;
  await answers(b, 'and the page below it still answers');

  // The frame of the app cannot be drawn: only the menu looks for one of its pages. Reloading twice empties what
  // is kept, except what waits to be sent.
  const { identifier } = await b.send('Page.addScriptToEvaluateOnNewDocument', { source: failing('Array.prototype.findIndex', 'this[0]?.icon') });
  await b.go('/', 900);
  check('an app that breaks as a whole says so', await says('Beröa lässt sich gerade nicht anzeigen'), (await b.text()).slice(0, 90).replace(/\s+/g, ' '));
  await b.shot('robust-broken-whole.png');
  const again = async () => {
    await b.evaluate(`[...document.querySelectorAll('.broken button')].at(-1).click()`);
    await sleep(1100);
  };
  await again();
  await again();
  check('reloading twice empties what was kept', (await b.evaluate(`localStorage['beroea.state']`)) !== null && (await says('Beröa lässt sich gerade nicht anzeigen')));
  await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await again();
  b.errors.length = 0;
  await answers(b, 'after everything broke');
  check('and nobody was signed out', (await ticksOf(anna)) === 2 && (await says('Hiob 1–5')));

  // The script does not arrive, or the browser is too old for it.
  await b.send('Network.setBlockedURLs', { urls: ['*main.ts*'] });
  await b.go('/', 600);
  check('without its script the page says nothing at first', !(await b.text()).trim());
  await sleep(12_000);
  check('and after a while what can be done', await says('Lade die Seite neu'));
  await b.shot('robust-late.png');
  await b.send('Network.setBlockedURLs', { urls: [] });

  // Nonsense over the live connection.
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `const Real = WebSocket; window.sockets = []; window.WebSocket = class extends Real { constructor(...a) { super(...a); if (String(a[0]).includes('/api/live')) sockets.push(this); } };` });
  await b.go('/group', 1200);
  b.errors.length = 0;
  const me = (await anna.call('GET', 'state')).json.me.id;
  for (const m of ['', 'x', 'null', '7', '[]', '{}', '{"t":"tick"}', '{"t":"tick","user":"x","ticks":null}', `{"t":"tick","user":"${me}","ticks":[null]}`, `{"t":"reading","user":"${me}"}`, `{"t":"reading","user":"${me}","reading":{"day":999}}`, '{"t":"unknown"}', '{"t":"hello"}', '{"t":"hello","v":7}', '{"t":"hello","v":"9.9.9.x"}']) {
    await b.evaluate(`sockets.at(-1).onmessage({ data: ${JSON.stringify(m)} })`);
    await sleep(60);
  }
  await sleep(900);
  await answers(b, 'after nonsense over the live connection');

  // A server that takes the question and never answers.
  await b.on('Fetch.requestPaused', () => {});
  await b.evaluate('localStorage.removeItem("beroea.state")');
  await b.send('Page.navigate', { url: 'http://localhost:5190/robots.txt' });
  await sleep(150);
  await b.evaluate('localStorage.removeItem("beroea.state")');
  await b.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] });
  await b.go('/', 3600);
  check('a server that hangs: the page says that it is loading', await says('Beröa wird geladen'), (await b.text()).slice(0, 60));
  await b.send('Fetch.disable');
  b.close();
});

// ---- Nonsense for the server ----------------------------------------------------------------------------

await part('server', async () => {
  const [anna, ben] = [await person('Anna'), await person('Ben')];
  const g = await group(anna, 'Probe', ben);
  const deep = JSON.parse('['.repeat(500) + ']'.repeat(500));
  const values = [null, true, 0, -1, 1.5, 1e308, '', ' ', 'x'.repeat(5000), '\u0000', '\ud83d', '\u202e', "'; DROP TABLE users;--", [], [null], {}, { a: 1 }, deep, ['x', 1]];
  const fields = {
    'POST auth/register': ['email', 'name', 'password', 'ticket', 'consent', 'invite', 'tz'],
    'POST auth/login': ['email', 'password', 'invite'],
    'POST auth/code': ['email'],
    'POST auth/code/check': ['ticket', 'code', 'invite'],
    'POST auth/request-reset': ['email'],
    'POST auth/reset': ['token', 'password'],
    'POST auth/verify': ['token'],
    'POST auth/email': ['email', 'password', 'ticket', 'code'],
    'POST auth/password': ['current', 'password', 'ticket', 'code'],
    'POST sync': ['ticks', 'own', 'quiz', 'prefs'],
    'POST reading': ['day', 'label', 'minutes', 'quiet'],
    'PATCH me': ['name', 'color', 'share', 'quiet', 'notify'],
    'POST groups': ['name'],
    [`PATCH groups/${g.id}`]: ['name'],
    'POST push': ['endpoint', 'keys', 'expirationTime'],
  };
  let n = 0;
  const bad = [];
  const ask = async (method, path, body) => {
    // A new network for every request: here the answers count, not the limits.
    const r = await anna.call(method, path, body, { 'CF-Connecting-IP': `10.${dice()}.${dice()}.${dice()}` });
    n++;
    if (r.status >= 500 || !r.json) bad.push(`${method} ${path} ${JSON.stringify(body)?.slice(0, 70)} → ${r.status} ${r.text.slice(0, 60)}`);
  };
  const jobs = [];
  for (const [what, keys] of Object.entries(fields)) {
    const [method, path] = what.split(' ');
    for (const k of keys) for (const v of values) jobs.push(() => ask(method, path, { [k]: v }));
    for (const v of values) jobs.push(() => ask(method, path, Object.fromEntries(keys.map((k) => [k, v]))));
    for (const v of [null, 7, 'x', [], undefined]) jobs.push(() => ask(method, path, v));
  }
  const inner = [null, 7, 'x', [], {}, [null, null, null, null], [0, 1, 'x', '2027-01-01'], [0, 1, 1e300, '2027-01-01'], [0, 1, 5, '2027-02-31'], [359, 1, Date.now() + 1e12, '2027-01-01'], { id: 'abcdef', title: '\u0000', total: 5, read: 9, at: 1, book: 'x' }, { id: 'abcdefgh', title: 'x\ud83d', total: 5, read: 1, at: Date.now(), book: null, created: 'x', finished: {} }];
  for (const v of inner) for (const k of ['ticks', 'own', 'quiz']) jobs.push(() => ask('POST', 'sync', { [k]: [v, v] }));
  for (const v of values) jobs.push(() => ask('POST', 'sync', { prefs: { value: v, at: Date.now() } }), () => ask('POST', 'sync', { prefs: { value: { start: v, startMonth: v, hints: v, tool: v, bibleserver: v, youversion: v, seenMonth: v, quiz: v }, at: Date.now() } }));
  for (const path of ['state', 'groups/%E0%A4%A', 'groups/' + 'x'.repeat(2000), 'invites/%00', 'invites/' + "'", 'pictures/x','watchwords/2027-13', 'watchwords/x', 'live', 'nothing', '%', 'me/picture/x'])
    for (const method of ['GET', 'POST', 'PATCH', 'DELETE', 'PUT']) if (!(method === 'DELETE' && path === 'me')) jobs.push(() => ask(method, path, method === 'GET' ? undefined : {}));
  // Six at a time, like the tabs of a few people.
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (jobs.length) await jobs.pop()().catch((e) => bad.push(e.message));
  }));
  check(`${n} pieces of nonsense, and the server never stumbles`, !bad.length, `${bad.length}: ${bad.slice(0, 5).join(' || ')}`);
  const s = await anna.call('GET', 'state');
  check('the account still opens', s.status === 200 && s.json?.me?.name?.trim().length > 0, `${s.status} ${JSON.stringify(s.json?.me?.name)}`);
  const seen = await ben.call('GET', 'state');
  check('and so does the one of a friend', seen.status === 200 && seen.json.groups.length === 1);
  const b = await open('server', anna);
  for (const path of ['/', '/plan', '/group', '/review', '/settings']) {
    await b.go(path, 800);
    await healthy(b, `after the nonsense, ${path}`);
  }
  b.close();
});

for (const p of people) await p.call('DELETE', 'auth/account', { password: PASSWORD }).catch(() => {});
done();
