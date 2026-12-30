// Uses the app like two friends would, with real clicks: create an account, found a group, accept the
// invitation, read together, quiz, settings, sheets and the back button. Creates two accounts of its own
// and deletes them at the end. Local server only.
//   node scripts/checks/flows.mjs
import { browser, client, LOCAL, PASSWORD, report, sleep } from './cdp.mjs';
import { codeFor, codeOf } from './db.mjs';

if (!LOCAL) throw new Error('Only for the local server');
const { check, note, done } = report();
const run = Date.now().toString(36);
const NOW = '2027-02-09T06:40';

const [a, b] = await Promise.all([browser('flow-a', { now: NOW }), browser('flow-b', { now: NOW })]);
for (const x of [a, b]) await x.size(390, 844);
/** Waits until the page shows a text (or no longer shows it) and says how long that took. */
async function until(page, text, { gone = false, ms = 4000 } = {}) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if ((await page.text()).includes(text) !== gone) return Date.now() - t0 || 1;
    await sleep(40);
  }
  return 0;
}
const sees = async (name, page, text, opts) => {
  const ms = await until(page, text, opts);
  const seen = ms ? '' : (await page.text()).replace(/\s+/g, ' ').slice(0, 700);
  // Late or never: that makes a difference when looking for the cause.
  const late = ms ? 0 : await until(page, text, { ...opts, ms: 10_000 });
  check(name, ms > 0, ms ? `${ms} ms` : `"${text}" ${opts?.gone ? 'still there' : 'missing'}, ${late ? `came ${late} ms too late` : 'never came'}: ${seen}`);
  return ms;
};
const sheet = (page) => page.evaluate(`!!document.querySelector('dialog[open]')`);
const step = async (name, fn) => {
  try {
    await fn();
  } catch (e) {
    check(name, false, e.message.split('\n')[0]);
  }
};
const register = async (page, name) => {
  await page.type('input[autocomplete=given-name]', name);
  await page.type('input[type=email]', `${name.toLowerCase()}-${run}@example.com`);
  await page.click('[role=radio]', 'Passwort');
  await page.type('#pw', PASSWORD);
  await page.click('.agree input');
  await page.click('button.main', 'Konto anlegen');
};
/** The same without a password. The page is thrown away while the code is looked up, as phones do. */
const registerByCode = async (page, name) => {
  await page.type('input[autocomplete=given-name]', name);
  await page.type('input[type=email]', `${name.toLowerCase()}-${run}@example.com`);
  await page.click('.agree input');
  await page.click('button.main', 'Code schicken');
  await sees('the code is on its way', page, `Wir haben einen Code an ${name.toLowerCase()}-${run}@example.com geschickt`);
  await page.go('/register');
  await sees('it is still asked for when the page was gone', page, 'Code aus der E-Mail');
  const code = await codeOf(page);
  await page.type('.code input', String((Number(code) + 1) % 1e6).padStart(6, '0'));
  await sees('a wrong code is no use', page, 'Dieser Code stimmt nicht');
  await page.click('button.link', 'Noch einmal schicken');
  await sees('not twice at once', page, 'gerade erst unterwegs');
  // Pasted together with the words around it.
  await page.type('.code input', `Code: ${code.slice(0, 3)} ${code.slice(3)}`);
};
// Links into the Bible open a new tab. Here they only count, nothing is fetched from outside.
const catchLinks = (page) => page.evaluate(`window.opened = []; addEventListener('click', (e) => { const l = e.target.closest?.('a[target=_blank]'); if (l) { e.preventDefault(); opened.push(l.href); } })`);

let link = '';
await step('account', async () => {
  await a.go('/');
  await a.click('.opts button', 'Eine Leiter');
  await sees('start page: the question can be answered', a, 'Oben steht der HERR');
  await a.click('a.btn', 'Konto anlegen');
  await sees('registration opens', a, 'So sieht dich deine Gruppe');
  await a.click('button.main', 'Code schicken');
  check('an empty form is not sent', (await a.evaluate('location.pathname')) === '/register');
  await register(a, 'Anna');
  await sees('new account lands on "Heute"', a, 'Hiob 1–5');
  await sees('first steps are offered', a, 'Zum Einstieg');
});
await step('beginning of the plan', async () => {
  await sees('the e-mail to confirm is mentioned', a, 'sieh auch im Spam-Ordner nach');
  await a.click('.narrow .shown .btn', 'Nichts angekommen?');
  await sees('and explained', a, 'Kein Spam');
  await a.key('Escape', 'Escape', 27);
  await a.click('.narrow [aria-label="Wann soll dein Plan beginnen?"]');
  await a.click('.narrow .shown .btn', 'Beginn wählen');
  const begin = async (month) => {
    await a.click('#plan .choice');
    await a.click(`#plan [role=option][aria-label="${month}"]`);
  };
  await begin('Februar 2027');
  check('the list closes after choosing', !(await a.evaluate(`!!document.querySelector('.choices:popover-open')`)));
  await sees('the plan can begin in February', a, 'Januar 2029');
  await a.click('nav a', 'Heute');
  await sees('with the ninth reading', a, '1. Mose 22–24');
  await a.go('/einstellungen#plan', 900);
  check('old addresses lead to the new ones', (await a.evaluate('location.pathname + location.hash')) === '/settings#plan');
  // The same with the keyboard: one to the left of February.
  await a.evaluate(`document.querySelector('#plan .choice').focus()`);
  await a.key('ArrowDown', 'ArrowDown', 40);
  await a.key('ArrowLeft', 'ArrowLeft', 37);
  await a.key('Enter', 'Enter', 13);
  await a.click('nav a', 'Heute');
  await sees('and in January again', a, 'Hiob 1–5');
});
await step('menus', async () => {
  await a.go('/settings', 900);
  for (const tool of ['YouVersion', 'ERF Bibleserver']) {
    await a.click('#reading [role=radio]', tool);
    await a.click('#reading .choice');
    const m = await a.evaluate(`(async () => { const l = document.querySelector('.choices:popover-open'); const all = [...l.querySelectorAll('[role=option]')]; l.scrollTop = 1e6; await new Promise((r) => setTimeout(r, 60)); return { below: Math.round(l.getBoundingClientRect().bottom - all.at(-1).getBoundingClientRect().bottom), broken: all.filter((e) => e.offsetHeight > 46 || e.scrollWidth > e.clientWidth).map((e) => e.textContent) }; })()`);
    check(`${tool}: every translation on one line, nothing empty below`, m.below <= 8 && !m.broken.length, JSON.stringify(m));
    await a.key('Escape', 'Escape', 27);
  }
  await a.click('nav a', 'Heute');
});
await step('bar at the bottom', async () => {
  const places = new Set();
  for (const tab of ['Plan', 'Gruppe', 'Rückblick', 'Plan', 'Heute']) {
    await a.evaluate(`window.seen = []; window.watch = true; (function f() { seen.push(innerWidth + ' ' + document.querySelector('nav').getBoundingClientRect().bottom); if (watch) requestAnimationFrame(f); })()`);
    await a.click('nav a', tab);
    for (const p of await a.evaluate('(watch = false, seen)')) places.add(p);
  }
  check('stands still while the page changes', places.size === 1, [...places].join(' / '));
});
await step('group', async () => {
  await a.click('nav a', 'Gruppe');
  await a.click('button', 'Gruppe anlegen');
  await a.type('dialog input', 'Probe ' + run);
  await a.click('dialog button.main', 'Gruppe anlegen');
  await sees('the invitation opens after founding a group', a, 'Freunde einladen');
  link = await a.evaluate(`document.querySelector('dialog input[readonly]')?.value ?? ''`);
  check('invitation link', /\/invite\/[\w-]{16,}$/.test(link), link);
  await b.go(new URL(link).pathname);
  await sees('the invitation says who reads', b, 'Anna liest die ganze Bibel');
  await sees('invitation names group and person', b, 'Lies mit in Probe ' + run);
  await b.click('a.main', 'Konto anlegen und beitreten');
  await sees('registration knows the group', b, 'Danach bist du in der Gruppe');
  await registerByCode(b, 'Ben');
  await sees('the newcomer lands on "Heute"', b, 'Hiob 1–5');
  await b.click('nav a', 'Gruppe');
  await sees('the newcomer sees the friend', b, 'Anna');
  await b.click('nav a', 'Heute');
  await a.key('Escape', 'Escape', 27);
  check('closing the invitation leaves the group open', (await a.evaluate('location.pathname')) === '/group');
  await sees('the founder sees the newcomer without reloading', a, 'Ben');
});
await step('reading', async () => {
  await a.click('nav a', 'Heute');
  await Promise.all([catchLinks(a), catchLinks(b)]);
  await a.click('.acts a.main', 'Jetzt lesen');
  check('the chapter opens in the Bible', /^https:\/\/www\.bibleserver\.com\/LUT\/Hiob1$/.test(await a.evaluate('opened[0]')), await a.evaluate('opened[0]'));
  await sees('"Jetzt lesen" shows the reading', a, 'Du hast gerade angefangen');
  await sees('the friend sees it live', b, 'Anna liest gerade');
  await b.click('button', 'Mitlesen');
  check('"Mitlesen" opens the reading', await sheet(b));
  await b.click('dialog a.main', 'Jetzt lesen');
  await sleep(300);
  await sees('both read', b, 'Du hast gerade angefangen');
  check('the sheet is closed again', !(await sheet(b)));
  await sees('and see each other', a, 'Ben');
  await a.click('.acts button.main', 'Fertig gelesen');
  await sees('done for today', a, 'Für heute fertig');
  await sees('undo is offered', a, 'Rückgängig');
  await sees('the friend sees that too', b, 'Anna hat heute schon gelesen');
  // A state fetched before the change but arriving after it must not bring the old one back.
  await b.evaluate(`window.realFetch = fetch; window.late = 0; window.fetch = async (...x) => { const r = await realFetch(...x); if (String(x[0]).endsWith('/state') && !late++) await new Promise((f) => setTimeout(f, 1500)); return r; }; dispatchEvent(new Event('online'))`);
  await sleep(400);
  await a.click('.toast button', 'Rückgängig');
  await sees('undo brings the reading back', a, 'Etwa 10 Minuten');
  await sleep(2600);
  check('a late answer does not bring the old state back', (await b.evaluate('late')) > 0 && !(await b.text()).includes('Anna hat heute schon gelesen'));
  await b.evaluate('void (window.fetch = realFetch)');
  await a.click('.acts button', 'Gelesen');
  await sees('marked as read directly', a, 'Für heute fertig');
  await b.click('.acts button', 'Abbrechen');
  await sees('cancelling ends the reading', b, 'Jetzt lesen');
});
// From here on the two do not need each other: side by side.
await Promise.all([
  (async () => {
    await step('quiz', async () => {
      await a.click('.acts a.main', 'Vier Fragen dazu');
      await sleep(500);
      let n = 0;
      for (; n < 4; n++) {
        const order = await a.evaluate(`!!document.querySelector('.opts .n')`);
        if (order) {
          for (let i = 0; i < 4; i++) await a.evaluate(`document.querySelectorAll('.opts button')[${i}].click()`);
          await sleep(80);
          await a.click('button.main', 'Reihenfolge prüfen');
        } else await a.click('.opts button');
        const t = await a.text();
        if (!/Richtig\.|Leider nicht\./.test(t)) break;
        const next = await a.evaluate(`(() => { const r = document.querySelector('.next').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; })()`);
        check(`question ${n + 1}: explanation, and the button to go on is on the screen`, next);
        await a.click('.next', undefined, { wait: 550 });
      }
      check('four questions answered', n === 4, String(n));
      await sees('result with the places in the Bible', a, 'Noch einmal');
      await a.click('button.main', 'Fertig');
      await sees('result on the page of today', a, 'Im Quiz');
    });
    await step('own book', async () => {
      await a.evaluate(`localStorage.setItem('beroea.now', '2027-02-20T07:00')`);
      await a.pretend('2027-02-20T07:00');
      await a.go('/');
      await sees('free time from the 16th', a, 'Offenes');
      await a.click('button', 'Etwas aussuchen');
      await a.type('dialog input', 'gala');
      await a.click('dialog button', 'Galater');
      await sleep(400);
      if (await sheet(a)) await a.key('Escape', 'Escape', 27);
      await sees('the chosen book is offered', a, 'Galater 1');
      await a.click('.acts button', 'Gelesen');
      await sees('the next chapter follows', a, 'Galater 2');
    });
  })(),
  (async () => {
    await step('list', async () => {
      const boxes = `[...document.querySelectorAll('.list [role=checkbox], .list input[type=checkbox], .list .tick')].filter((e) => e.checkVisibility()).length`;
      note('tick boxes in the month: ' + (await b.evaluate(boxes)));
      await b.click('.list .slot:not(.shut) .tick');
      await sleep(600);
      const before = await b.evaluate(`document.querySelector('.card header .nb')?.textContent.trim()`);
      await b.go('/');
      const after = await b.evaluate(`document.querySelector('.card header .nb')?.textContent.trim()`);
      check('a tick is still there after reloading', before === after && /^[1-9]/.test(after ?? ''), `${before} / ${after}`);
      await b.click('.row', 'Hiob 6');
      check('a reading opens as a sheet', await sheet(b));
      await b.evaluate('history.back()');
      await sleep(500);
      check('"back" closes the sheet and stays on the page', !(await sheet(b)) && (await b.evaluate('location.pathname')) === '/');
      await b.click('.row', 'Hiob 6');
      await b.key('Escape', 'Escape', 27);
      await sleep(300);
      check('Escape closes the sheet', !(await sheet(b)));
    });
    await step('plan', async () => {
      await b.click('nav a', 'Plan');
      await b.click('.m[aria-label^="März"]');
      await sees('a month opens', b, '2. Mose 1');
      await b.click('[aria-label="Monat vor"]');
      await sees('the arrow leads to the next one', b, 'April 2027');
      await b.click('[aria-label="Eine Stelle suchen"]');
      await b.type('input[type=search]', 'r');
      await sees('one letter offers books', b, 'Richter');
      const edges = await b.evaluate(`['.find input', '.card'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.right].join(); })`);
      check('the field is as wide as the cards', edges[0] === edges[1], edges.join(' / '));
      await b.click('button.set', 'Römer');
      await sees('a tap on a book lists its readings', b, 'Römer 1');
      await b.type('input[type=search]', 'Römer 8');
      await sees('search finds a chapter', b, 'Eine Lesung');
      await b.type('input[type=search]', 'Quatsch');
      await sees('search without a hit explains itself', b, 'Dazu gibt es keine Lesung');
    });
    await step('month and book finished', async () => {
      const tickAll = async (n) => {
        for (let i = 0; i < n; i++) if (await b.evaluate(`(() => { const t = document.querySelectorAll('.month li .tick')[${i}]; if (t.getAttribute('aria-checked') === 'true') return false; t.click(); return true; })()`)) await sleep(60);
      };
      await b.go('/plan?month=0');
      await tickAll(14);
      await sees('one reading before the end the plan says so', b, 'Noch eine Lesung, dann bekommt der Januar sein Bild');
      check('no celebration yet', !(await sheet(b)));
      await tickAll(15);
      await sees('the last reading of a month is celebrated', b, 'Der Januar ist gelesen');
      check('with its picture', await b.evaluate(`!!document.querySelector('dialog[open] .scene svg')`));
      await b.click('dialog button', 'Weiter');
      await sleep(400);
      check('"Weiter" leads back to the plan', !(await sheet(b)) && (await b.evaluate('location.pathname')) === '/plan');
      await b.click('.month li:last-child .tick');
      await b.click('.month li:last-child .tick');
      await sleep(1100);
      check('taken back and ticked again, it is not celebrated twice', !(await sheet(b)));
      await b.click('[aria-label="Monat vor"]', undefined, { wait: 700 });
      await tickAll(7);
      await sees('a finished book is shown', b, 'alle 50 Kapitel');
      await b.click('.feast button', 'Im Regal ansehen', { wait: 900 });
      check('its button leads to the shelf', (await b.evaluate('location.pathname')) === '/review');
      check('66 books stand there', (await b.evaluate(`document.querySelectorAll('.shelf button').length`)) === 66);
      await b.click('.shelf button', '1. Mose');
      await sees('a book opens with its chapters', b, 'Alle 50 Kapitel gelesen');
      check('every chapter is a link', (await b.evaluate(`document.querySelectorAll('dialog .chapters a.on').length`)) === 50);
      await b.key('Escape', 'Escape', 27);
    });
  })(),
]);
await step('picture', async () => {
  await b.click('nav a', 'Heute');
  await a.click('.me');
  // Red above, blue below. Enlarged and pulled down, only the red part is left.
  await a.photo('input[type=file]');
  check('the chosen photo opens for cutting', await sheet(a));
  for (let i = 0; i < 2; i++) await a.click('dialog [aria-label="Größer"]');
  const [x, y] = await a.point('.stage');
  await a.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  for (let i = 1; i <= 8; i++) await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y: y + i * 30, button: 'left', buttons: 1 });
  await a.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y: y + 240, button: 'left', clickCount: 1 });
  await a.click('dialog button.main', 'Übernehmen');
  await sleep(900);
  check('the sheet closes after saving', !(await sheet(a)));
  /** Side and colours above and below of the picture in a circle. */
  const look = (page, where) =>
    page.evaluate(`(async () => { const i = document.querySelector('${where} .avatar img'); if (!i) return 'none'; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = i.naturalWidth; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const at = (y) => { const d = x.getImageData(c.width / 2, c.height * y, 1, 1).data; return d[0] > d[2] ? 'red' : 'blue'; }; return [c.width, at(0.1), at(0.9)].join(' '); })()`);
  check('the own picture is there', (await look(a, '.me')) === '320 red red', await look(a, '.me'));
  check('the friend sees it without reloading', (await look(b, '.strip')) === '320 red red', await look(b, '.strip'));
  await a.click('button', 'Entfernen');
  await sleep(700);
  check('taken away, the letter is back for both', (await look(a, '.me')) === 'none' && (await look(b, '.strip')) === 'none');
  await a.click('nav a', 'Heute');
});
await step('settings', async () => {
  await b.click('nav a', 'Heute');
  await a.click('.me');
  await a.click('.set', 'Animationen');
  check('animations can be switched off', (await a.evaluate('document.documentElement.dataset.motion')) === 'off');
  const moving = await a.evaluate(`document.getAnimations().length`);
  await a.click('[role=radio]', 'Dunkel');
  check('dark appearance', (await a.evaluate('document.documentElement.dataset.theme')) === 'dark', `${moving} animations running`);
  await a.click('nav a', 'Rückblick');
  const still = await a.evaluate(`document.getAnimations().filter((x) => x.playState === 'running').length`);
  check('nothing moves on a page change without animations', still === 0, String(still));
  await a.click('.me');
  await a.click('.set', 'Animationen');
  await a.click('button[title="Blau"]');
  await sleep(400);
  const icons = () => a.evaluate(`fetch('/manifest.webmanifest').then((r) => r.json()).then((m) => [document.querySelector('link[rel=apple-touch-icon]').getAttribute('href'), m.icons[0].src].join(' '))`);
  check('the icon takes over the colour', (await icons()) === '/icon/2060c9/180.png /icon/2060c9/192.png', await icons());
  await a.click('button[title="Eigene Farbe"]');
  await a.type('dialog input', '#0a7');
  await a.click('dialog button.main', 'Übernehmen');
  await sleep(400);
  check('a colour of one\'s own', (await icons()).startsWith('/icon/00aa77/180.png'), await icons());
  await a.click('.set', 'Still lesen');
  await sleep(500);
  await a.type('input[autocomplete=given-name]', 'Anna-Lena');
  await a.evaluate('document.activeElement.blur()');
  await sees('the friend sees the new name', b, 'Anna-Lena');
  await a.evaluate(`document.querySelectorAll('.opts button')[2].click()`);
  await sleep(300);
  // The time of the reminder on two wheels
  await a.click('.set', 'Tägliche Erinnerung', { wait: 500 });
  const time = () => a.evaluate(`document.querySelector('#notifications .btn')?.textContent.trim()`);
  const before = await time();
  await a.click('#notifications .btn', undefined, { wait: 700 });
  await a.evaluate(`document.querySelector('.wheel').focus()`);
  await a.key('ArrowDown', 'ArrowDown', 40);
  await sleep(700);
  await a.click('dialog .btn', 'Übernehmen', { wait: 700 });
  const hours = [before, await time()].map((t) => parseInt(t, 10));
  check('the time of the reminder is one hour later', (hours[0] + 1) % 24 === hours[1], hours.join(' → '));
  // How large everything is
  const drawn = () => a.evaluate(`[innerWidth, Math.round(visualViewport.scale * 100), document.documentElement.scrollWidth]`);
  const usual = await drawn();
  await a.click('[aria-label="Größer"]', undefined, { wait: 700 });
  const larger = await drawn();
  await a.go('/settings', 900);
  const kept = await drawn();
  check('drawn larger, at once and after opening it again', usual.join() === '433,90,433' && larger[1] === 99 && Math.abs(larger[0] - 390 / 0.99) < 1.5 && larger[2] === larger[0] && kept.join() === larger.join(), [usual, larger, kept].join(' / '));
  await a.click('[aria-label="Kleiner"]', undefined, { wait: 700 });
  check('and as before again', (await drawn()).join() === usual.join());
  await a.click('nav a', 'Heute');
  check('with a printed Bible there is no link', !(await a.evaluate(`!!document.querySelector('.acts a[target=_blank]')`)));
});
await step('leaving', async () => {
  await b.click('nav a', 'Gruppe');
  await b.click('[aria-label="Gruppe verwalten"]');
  await b.click('.hold', 'Gruppe verlassen');
  await sees('a short press only explains', b, 'Halte die Taste gedrückt');
  await b.click('.hold', 'Gruppe verlassen', { hold: 1300, wait: 700 });
  await sees('holding leaves the group', b, 'Du bist nicht mehr in Probe');
});
await step('signing in with a code', async () => {
  await b.click('.me');
  await b.click('.set', 'Abmelden', { wait: 900 });
  await b.go('/login');
  // An address without an account first, then the right one.
  await b.type('input[type=email]', `nobody-${run}@example.com`);
  await b.click('.btn', 'Code per E-Mail schicken', { wait: 900 });
  await b.type('.code input', await codeOf(b));
  await sees('an unknown address: an account is offered', b, 'gibt es noch kein Konto');
  await b.click('.link', 'Andere Adresse');
  await b.evaluate(`document.querySelector('input[type=email]').value = ''`);
  await b.type('input[type=email]', `ben-${run}@example.com`);
  await b.click('.btn', 'Code per E-Mail schicken', { wait: 900 });
  await b.type('.code input', await codeOf(b));
  await sees('signed in with the code', b, 'Zum Einstieg');
  check('nothing of it stays on the device', (await b.evaluate(`localStorage.getItem('beroea.code')`)) === null);
  // The same proof opens what is serious.
  const proof = async () => {
    let ticket = '';
    b.on('Network.responseReceived', (e) => e.response.url.endsWith('/api/auth/code') && (ticket = e.requestId));
    await b.click('dialog .btn', 'Code schicken', { wait: 1200 });
    const { body } = await b.send('Network.getResponseBody', { requestId: ticket });
    await b.type('dialog .field input', codeFor(JSON.parse(body).ticket));
  };
  await b.go('/settings');
  await b.click('.set', 'Passwort festlegen');
  await b.type('dialog input[type=password]', PASSWORD);
  await proof();
  await sees('a password can be chosen later', b, 'Das Passwort gilt');
  await sees('and changed from then on', b, 'Passwort ändern');
});
await step('account deletion', async () => {
  const remove = async (p, name) => {
    await p.go('/settings');
    await p.click('.set', 'Konto löschen');
    await p.type('dialog input[type=password]', 'wrong-password');
    await p.click('dialog .hold', undefined, { hold: 1300, wait: 900 });
    await sees(`${name}: a wrong password deletes nothing`, p, 'Passwort stimmt nicht');
    await p.type('dialog input[type=password]', PASSWORD);
    await p.click('dialog .hold', undefined, { hold: 1300, wait: 900 });
    await sees(`${name}: account deleted`, p, 'Die ganze Bibel in zwei');
  };
  await Promise.all([remove(a, 'Anna-Lena'), remove(b, 'Ben')]);
  const gone = await client().call('POST', 'auth/login', { email: `anna-${run}@example.com`, password: PASSWORD });
  check('signing in is no longer possible', gone.status >= 400, String(gone.status));
});
const odd = [...a.errors, ...b.errors].filter((e) => !/status of 40[0-9]/.test(e));
check('nothing in the console', !odd.length, odd.slice(0, 3).join(' | ').slice(0, 300));
a.close();
b.close();
done();
