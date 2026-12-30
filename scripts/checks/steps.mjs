// "Zum Einstieg" on "Heute": every step is answered on the spot, and an answer counts, also when everything
// stays as suggested. Two accounts of its own, deleted at the end. Local server only.
//   node scripts/checks/steps.mjs
import { browser, client, LOCAL, PASSWORD, report, sleep } from './cdp.mjs';
import { db } from './db.mjs';

if (!LOCAL) throw new Error('Only for the local server');
const { check, done } = report();
const JANUARY = 2027 * 12;

async function person(name, now, size) {
  const c = client();
  const ip = { 'CF-Connecting-IP': `10.9.${Date.now() % 250}.${(process.pid + name.length) % 250}` };
  const call = (method, path, body) => c.call(method, path, body, ip);
  const email = `steps-${name.toLowerCase()}-${process.pid}-${Date.now().toString(36)}@example.com`;
  const r = await call('POST', 'auth/register', { email, name, password: PASSWORD, consent: true, tz: 'Europe/Berlin' });
  if (r.status !== 200) throw new Error(r.text);
  await call('POST', 'sync', { prefs: { value: { start: JANUARY }, at: Date.now() - 5000 } });
  const b = await browser('steps-' + name, { cookie: c.cookie, now });
  await b.size(...size);
  const card = size[0] < 1000 ? '.narrow' : '.broad';
  /** What the card shows, and whether a sheet lies over the page. */
  const look = () =>
    b.evaluate(`(() => { const c = document.querySelector('${card} .words')?.closest('section'); return {
      count: c?.querySelector('.count .nb').textContent ?? 'gone', step: c?.querySelector('.words .shown h3').textContent ?? '', stations: c?.querySelectorAll('ol li').length ?? 0,
      path: location.pathname, sheet: document.querySelector('dialog[open] h2')?.textContent ?? '' }; })()`);
  return {
    b, call, email, look,
    /** Presses the button of the step that is explained. */
    go: (wait = 700) => b.click(`${card} .words .shown .btn`, undefined, { wait }),
    async is(what, wanted) {
      let now;
      // The sheet closes with a step back in the history, which takes a moment.
      for (let i = 0; i < 25; i++) {
        now = await look();
        if (Object.entries(wanted).every(([k, v]) => now[k] === v)) return check(what, true);
        await sleep(80);
      }
      check(what, false, JSON.stringify(now));
    },
    prefs: async () => {
      await sleep(900);
      return (await call('GET', 'state')).json.prefs;
    },
    async leave() {
      check(`${name}: nothing in the console`, !b.errors.length, b.errors.slice(0, 3).join(' | '));
      b.close();
      await call('DELETE', 'auth/account', { password: PASSWORD });
    },
  };
}
/** Stands in for the browser's own question and for the push service, so nothing goes out. */
const pretendPush = (b, answer) =>
  b.evaluate(`(() => {
    const real = fetch;
    window.fetch = (url, init) => (String(url).startsWith('/api/push') ? Promise.resolve(Response.json({ ok: true })) : real(url, init));
    Notification.requestPermission = async () => '${answer}';
    let sub = null;
    const reg = { pushManager: { getSubscription: async () => sub, subscribe: async () => (sub = { endpoint: 'https://example.com/x', toJSON: () => ({}) }) } };
    Object.defineProperty(navigator, 'serviceWorker', { value: { getRegistration: async () => reg, register: async () => reg, ready: Promise.resolve(reg) } });
  })()`);

/** One after the other on a phone, up to the last. */
async function allSix() {
  const p = await person('Ruth', '2027-02-09T06:40', [390, 844]);
  const { b, go, is } = p;
  try {
    await b.go('/', 1500);
    await is('six steps, the e-mail first', { count: '0 von 6', step: 'E-Mail-Adresse bestätigen' });
    await go();
    await is('the e-mail is explained on the spot', { path: '/', sheet: 'E-Mail-Adresse bestätigen' });
    await b.key('Escape', 'Escape', 27);
    db.prepare('UPDATE users SET email_verified = 1 WHERE email = ?').run(p.email);
    await b.go('/', 1500);
    await is('confirmed: the step is ticked off', { count: '1 von 6', step: 'Wann soll dein Plan beginnen?', stations: 6 });

    await go();
    await is('the beginning is asked for on the spot', { path: '/', sheet: 'Wann soll dein Plan beginnen?' });
    await b.click('dialog [aria-label="Schließen"]');
    await is('closed without an answer: still open', { count: '1 von 6', sheet: '' });
    await go();
    await b.click('dialog .btn.main', 'Im Januar 2027 beginnen');
    await is('the suggested month counts as an answer', { count: '2 von 6', step: 'Womit möchtest du lesen?', path: '/', sheet: '' });
    let prefs = await p.prefs();
    check('and changes nothing else', prefs.start === JANUARY && prefs.startMonth === 0, JSON.stringify(prefs));

    await go();
    await is('the Bible is asked for on the spot', { path: '/', sheet: 'Womit möchtest du lesen?' });
    const height = () => b.evaluate(`document.querySelector('dialog').offsetHeight`);
    const high = await height();
    await b.click('dialog [role=radio]', 'Eigene Bibel');
    check('the choices stay where they are', (await height()) === high, `${high} → ${await height()}`);
    await b.click('dialog [role=radio]', 'YouVersion');
    await b.click('dialog .choice[role=combobox]');
    await b.key('Escape', 'Escape', 27);
    await is('Escape closes only the list', { sheet: 'Womit möchtest du lesen?' });
    await b.click('dialog .choice[role=combobox]');
    await b.click('dialog [role=option]', 'Elberfelder 1971');
    prefs = await p.prefs();
    check('nothing is taken before the button', prefs.tool === 'bibleserver', prefs.tool);
    await b.click('dialog .btn.main', 'Übernehmen');
    await is('the answer counts', { count: '3 von 6', step: 'Mit Freunden lesen', path: '/', sheet: '' });
    prefs = await p.prefs();
    check('the Bible and the translation are kept', prefs.tool === 'youversion' && prefs.youversion === '58', JSON.stringify(prefs));

    await go();
    await b.type('dialog input', 'Einstieg');
    await b.click('dialog .btn.main', 'Gruppe anlegen', { wait: 900 });
    await is('after the group comes the invitation', { path: '/', sheet: 'Freunde einladen' });
    await b.click('dialog [aria-label="Schließen"]');
    await is('nobody invited yet: the next step says so', { count: '3 von 6', step: 'Freunde einladen' });
    await go();
    await b.click('dialog .btn', 'Kopieren');
    await b.click('dialog [aria-label="Schließen"]');
    await is('the link was copied: that counts', { count: '4 von 6', step: 'Mitteilungen einschalten', sheet: '' });

    await pretendPush(b, 'granted');
    await go(900);
    await is('notifications are turned on without leaving the page', { count: '5 von 6', step: 'Die erste Lesung abhaken', path: '/', sheet: '' });

    await go();
    await is('the first reading opens', { path: '/', sheet: 'Hiob 1–5' });
    await b.click('dialog .btn', 'Gelesen');
    await is('everything is done and the card has gone', { count: 'gone', path: '/', sheet: '' });
    prefs = await p.prefs();
    await b.go('/', 1500);
    await is('also on a device without notifications', { count: 'gone' });
    check('the answers belong to the account', ['start', 'tool', 'invited', 'push'].every((h) => prefs.hints.includes(h)), prefs.hints.join(' '));
  } catch (e) {
    check('all six steps', false, e.message);
    await b.shot('steps-ruth.png');
  }
  await p.leave();
}

/** Other ways to the same questions, on a computer. */
async function otherWays() {
  const p = await person('Boas', '2026-12-30T21:00', [1280, 860]);
  const { b, go, is } = p;
  try {
    await b.go('/settings', 1500);
    await b.click('#plan .choice');
    await b.click('#plan [role=option][aria-label="Januar 2027"]');
    let prefs = await p.prefs();
    check('the same month taken in the settings counts too', prefs.hints.includes('start') && prefs.start === JANUARY, prefs.hints.join(' '));
    await b.click('nav a', 'Heute', { wait: 900 });
    await is('and is ticked off on "Heute"', { count: '1 von 6' });

    await b.click('.link', 'Einen anderen Beginn wählen', { wait: 700 });
    await is('the large picture asks on the spot as well', { path: '/', sheet: 'Wann soll dein Plan beginnen?' });
    const place = () => b.evaluate(`(() => { const r = document.querySelector('dialog .months').getBoundingClientRect(); return Math.round(r.top) + ' ' + Math.round(r.height); })()`);
    await b.click('dialog [aria-label="Ein Jahr zurück"]');
    const before = await place();
    await b.click('dialog .months button', 'Okt');
    check('the months stay where they are', (await place()) === before, `${before} → ${await place()}`);
    await b.click('dialog label.set', 'Vergangene Monate nachholen');
    await b.click('dialog .btn.main', 'Im Oktober 2026 beginnen');
    await is('chosen without leaving the page', { path: '/', sheet: '' });
    prefs = await p.prefs();
    check('October, and what lies before December is not open', prefs.start === 2026 * 12 + 9 && prefs.startMonth === 2, `${prefs.start} ${prefs.startMonth}`);

    await b.click('.broad ol button[aria-label="Mitteilungen einschalten"]');
    await pretendPush(b, 'denied');
    await go(900);
    check('refused: a message says where to change it', (await b.text()).includes('Dein Browser lässt keine Mitteilungen zu'));
    await is('and the step no longer waits for it', { count: '1 von 5', stations: 5, path: '/' });
  } catch (e) {
    check('other ways', false, e.message);
    await b.shot('steps-boas.png');
  }
  await p.leave();
}
await Promise.all([allSix(), otherWays()]);
done();
