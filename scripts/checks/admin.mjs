// The area for whoever runs the app, and the texts it can open for single accounts: that everything in it works,
// and above all that nobody else notices any of it. Needs ADMIN_EMAILS=admin@example.com in .dev.vars. Makes its
// own people and deletes them at the end.
//   node scripts/checks/admin.mjs
import { randomBytes } from 'node:crypto';
import { ADMIN, BASE, browser, client, LOCAL, PASSWORD, report, sleep } from './cdp.mjs';
import { db } from './db.mjs';

if (!LOCAL || !db) throw new Error('Only for the local server, next to its database');
const { check, note, done } = report();
const run = randomBytes(4).toString('hex');
let ip = 1;
function person() {
  const c = client();
  const own = `10.${1 + Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${ip++}`;
  const { call } = c;
  c.call = (m, p, b, h = {}) => call(m, p, b, { 'CF-Connecting-IP': own, ...h });
  return c;
}
async function register(name) {
  const c = person();
  c.email = `${name.toLowerCase()}-${run}@example.com`;
  const r = await c.call('POST', 'auth/register', { email: c.email, name, password: PASSWORD, consent: true });
  if (r.status !== 200) throw new Error(`register ${name}: ${r.status} ${r.text}`);
  c.id = (await c.call('GET', 'state')).json.me.id;
  return c;
}
const state = async (c) => (await c.call('GET', 'state')).json;
const verify = (email, on) => db.prepare('UPDATE users SET email_verified = ? WHERE email = ?').run(on, email);

// Something to open. What is stored already stays as it is.
const had = !!db.prepare("SELECT 1 FROM library WHERE id = 'about'").get();
const put = db.prepare("INSERT OR REPLACE INTO library (id, part, type, data) VALUES (?, ?, 'application/json', ?)");
if (!had) put.run('about', 0, JSON.stringify({ v: 'check', name: 'Sample', short: 'Sample' }));
put.run('check-sample', 0, '{"text":"first ');
put.run('check-sample', 1, 'and second"}');
const about = JSON.parse(db.prepare("SELECT data FROM library WHERE id = 'about'").get().data);

const admin = person();
if ((await admin.call('POST', 'auth/login', { email: ADMIN.email, password: PASSWORD })).status !== 200) await admin.call('POST', 'auth/register', { email: ADMIN.email, name: ADMIN.name, password: PASSWORD, consent: true });
const [ben, eve] = [await register('Ben'), await register('Eve')];
admin.id = (await state(admin)).me.id;

// ---- Nobody else notices anything
const ROUTES = [
  ['GET', 'admin'], ['GET', 'admin/stats'], ['GET', 'admin/users'], ['GET', `admin/users/${eve.id}`], ['PATCH', `admin/users/${ben.id}`, { library: 1 }], ['DELETE', `admin/users/${eve.id}`],
  ['POST', `admin/users/${eve.id}/link`], ['DELETE', `admin/users/${eve.id}/sessions`], ['GET', 'admin/groups'], ['POST', 'admin/query', { sql: 'SELECT 1' }],
  ['GET', 'library'], ['GET', 'library/about'], ['GET', 'library/index'], ['GET', 'library/check-sample'], ['GET', `library/check-sample?v=${about.v}`], ['POST', 'library/check-sample', {}],
];
/** What an answer looks like from outside, without what differs every time. */
const face = (r) => JSON.stringify([r.status, r.text, [...r.headers].filter(([k]) => !['date', 'cf-ray', 'x-request-id'].includes(k))]);
async function closed(who, c) {
  const unknown = Object.fromEntries(await Promise.all(['GET', 'POST', 'PATCH', 'DELETE'].map(async (m) => [m, face(await c.call(m, 'no-such-thing', m === 'POST' || m === 'PATCH' ? {} : undefined))])));
  for (const [m, p, b] of ROUTES) {
    const r = await c.call(m, p, b);
    check(`${who}: ${m} ${p.replace(eve.id, ':eve').replace(ben.id, ':ben').replace(about.v, '…')} is like an unknown address`, r.status === 404 && face(r) === unknown[m], face(r) === unknown[m] ? '' : face(r).slice(0, 200));
  }
}
await closed('Guest', person());
await closed('Ben', ben);
const own = db.prepare('SELECT library FROM users WHERE id = ?').get(admin.id).library;
const open = (on) => db.prepare('UPDATE users SET library = ? WHERE id = ?').run(on, admin.id);
verify(ADMIN.email, 0);
open(0);
await closed('Admin with an unconfirmed address', admin);
check('And the state does not show it either', !('admin' in (await state(admin)).me));
verify(ADMIN.email, 1);
open(own);
{
  const s = await state(ben);
  check('The state of others holds no hint', !('admin' in s.me) && !('library' in s.me) && !/library|admin/i.test(JSON.stringify(s)));
  const r = await ben.call('PATCH', 'me', { library: 1, admin: true, name: 'Ben' });
  check('Nobody can open it for themselves', !('library' in r.json.me) && !('library' in (await state(ben)).me));
  await ben.call('POST', 'sync', { prefs: { value: { library: 1, admin: true }, at: Date.now() } });
  check('Not with the settings either', !/library|admin/i.test(JSON.stringify(await state(ben))));
}

// ---- Accounts
{
  const s = (await admin.call('GET', 'admin/stats')).json;
  const n = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  check('Figures', s.users === n && Object.values(s).every((v) => v !== undefined) && s.newest.length === Math.min(5, n) && s.bytes > 0 && s.libraryName === about.name, `${s.users} accounts`);
  const found = (await admin.call('GET', `admin/users?q=${encodeURIComponent(ben.email.toUpperCase())}`)).json;
  check('Finds an account by its address', found.users.length === 1 && found.users[0].id === ben.id && !found.more);
  check('A percent sign finds nothing', (await admin.call('GET', 'admin/users?q=%25')).json.users.length === 0);
  for (const sort of ['new', 'read', 'name', "name; DROP TABLE users"]) check(`Sorted by ${sort}`, (await admin.call('GET', `admin/users?sort=${encodeURIComponent(sort)}`)).json.users.length === Math.min(100, n));
  const d = await admin.call('GET', `admin/users/${ben.id}`);
  check('Everything about one account, without secrets', d.json.email === ben.email && d.json.sessions.length === 1 && !/pw_hash|pbkdf2|token|p256dh/.test(d.text));
  check('Unknown account', (await admin.call('GET', 'admin/users/nobody')).status === 404);
}
{
  const now = Date.now();
  await ben.call('POST', 'sync', { ticks: [[0, 1, now - 5000, '2027-01-01'], [1, 1, now - 4000, '2027-01-02']], quiz: [[0, 3, 4, now]] });
  const d = (await admin.call('GET', `admin/users/${ben.id}`)).json;
  check('What was read', d.read.join() === '0,1' && d.days === 2 && d.quiz.join() === '3,4' && d.lastTicks[0][0] === 1, JSON.stringify([d.read, d.days, d.quiz]));
  await ben.call('PATCH', 'me', { quiet: 1 });
  await ben.call('POST', 'reading', { day: 2 });
  check('Whoever reads quietly is not listed here either', !(await admin.call('GET', 'admin/stats')).json.reading.some((r) => r.id === ben.id));
  await ben.call('PATCH', 'me', { quiet: 0 });
  await ben.call('POST', 'reading', { day: 2 });
  check('Whoever reads is listed', (await admin.call('GET', 'admin/stats')).json.reading.some((r) => r.id === ben.id));
  await ben.call('DELETE', 'reading');
}
{
  check('Another name', (await admin.call('PATCH', `admin/users/${ben.id}`, { name: '  Benjamin ' })).status === 200 && (await state(ben)).me.name === 'Benjamin');
  check('An address that is taken', (await admin.call('PATCH', `admin/users/${ben.id}`, { email: eve.email })).json.error === 'email-taken');
  check('An address that is none', (await admin.call('PATCH', `admin/users/${ben.id}`, { email: 'x@y' })).json.error === 'invalid-email');
  check('Unknown fields change nothing', (await admin.call('PATCH', `admin/users/${ben.id}`, { pw_hash: 'x', id: 'y' })).status === 400);
  ben.email = `benjamin-${run}@example.com`;
  await admin.call('PATCH', `admin/users/${ben.id}`, { email: ben.email, verified: 1 });
  const { me } = await state(ben);
  check('Another address, confirmed', me.email === ben.email && me.emailVerified === true);
  for (const [name, m, body] of [['address', 'PATCH', { email: `other-${run}@example.com` }], ['confirmation', 'PATCH', { verified: 0 }], ['account', 'DELETE']]) check(`The own ${name} stays`, (await admin.call(m, `admin/users/${admin.id}`, body)).json.error === 'own-account');
  check('Still signed in as admin', (await state(admin)).me.admin === true);
}

// ---- A link for a new password
{
  const { link } = (await admin.call('POST', `admin/users/${eve.id}/link`)).json;
  const token = link.split('/reset-password#')[1];
  check('Link for a new password', token?.length > 20, link.replace(token, '…'));
  check('It does not confirm an address', (await person().call('POST', 'auth/verify', { token })).status === 400);
  const { link: again } = (await admin.call('POST', `admin/users/${eve.id}/link`)).json;
  check('A new one replaces it', (await person().call('POST', 'auth/reset', { token, password: 'another-password-1' })).json.error === 'invalid-token');
  const p = person();
  const fresh = again.split('#')[1];
  check('It sets a new password', (await p.call('POST', 'auth/reset', { token: fresh, password: 'another-password-1' })).status === 200);
  check('Only once', (await person().call('POST', 'auth/reset', { token: fresh, password: 'another-password-2' })).status === 400);
  check('The old sessions are over', (await state(eve)).me === null);
  await eve.call('POST', 'auth/login', { email: eve.email, password: 'another-password-1' });
  check('The address is as unconfirmed as before', (await state(eve)).me?.emailVerified === false);
  await admin.call('DELETE', `admin/users/${eve.id}/sessions`);
  check('Signed out everywhere', (await state(eve)).me === null);
  await eve.call('POST', 'auth/login', { email: eve.email, password: 'another-password-1' });
}

// ---- Groups
{
  await ben.call('POST', 'groups', { name: 'Check' });
  const [g] = (await state(ben)).groups;
  check('Finds the group', (await admin.call('GET', 'admin/groups?q=chec')).json.groups.some((x) => x.id === g.id && x.members === 1 && x.owner === 'Benjamin'));
  check('Takes someone in', (await admin.call('PUT', `admin/groups/${g.id}/members/${eve.id}`)).status === 200 && (await state(eve)).groups[0]?.id === g.id);
  check('Not someone who does not exist', (await admin.call('PUT', `admin/groups/${g.id}/members/nobody`)).status === 404);
  await admin.call('POST', `admin/groups/${g.id}/members/${eve.id}`);
  const roles = (await admin.call('GET', `admin/groups/${g.id}`)).json.members.map((m) => `${m.id === eve.id ? 'eve' : 'ben'} ${m.role}`).sort().join();
  check('Hands it over', roles === 'ben member,eve owner', roles);
  await admin.call('PATCH', `admin/groups/${g.id}`, { name: 'Checked' });
  await admin.call('POST', `admin/groups/${g.id}/invite`);
  const after = (await state(ben)).groups[0];
  const invite = (await admin.call('GET', `admin/groups/${g.id}`)).json.invite;
  check('New name and invitation', after.name === 'Checked' && invite !== g.invite && (await person().call('GET', `invites/${g.invite}`)).status === 404);
  await admin.call('DELETE', `admin/groups/${g.id}/members/${eve.id}`);
  check('Takes someone out, the group goes on', (await state(eve)).groups.length === 0 && (await state(ben)).groups[0].role === 'owner');
  await admin.call('DELETE', `admin/groups/${g.id}`);
  check('Deletes the group', (await state(ben)).groups.length === 0);
}

// ---- Questions to the database
{
  const ask = async (sql) => (await admin.call('POST', 'admin/query', { sql })).json;
  const before = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  const r = await ask('SELECT COUNT(*) AS n FROM users;');
  check('A question', r.columns?.join() === 'n' && r.rows[0][0] === before);
  check('WITH is a question too', (await ask('WITH x AS (SELECT 1 AS a) SELECT a FROM x')).rows?.[0][0] === 1);
  for (const sql of ['DELETE FROM users', 'UPDATE users SET library = 1', 'DROP TABLE users', 'PRAGMA table_info(users)', 'SELECT 1; DELETE FROM users', 'WITH x AS (SELECT 1) DELETE FROM users', "WITH x AS (SELECT id FROM users) UPDATE users SET name = 'x'", 'SELECT 1) UNION SELECT * FROM (DELETE FROM users', "INSERT INTO groups VALUES ('a','b','c',1)", "ATTACH DATABASE 'x' AS y"]) {
    const a = await ask(sql);
    check(`Refused: ${sql}`, a.error === 'read-only' || a.error === 'bad-query', a.error);
  }
  check('Nothing has changed', db.prepare('SELECT COUNT(*) AS n FROM users').get().n === before && db.prepare('SELECT COUNT(*) AS n FROM users WHERE library = 1 AND id IN (?, ?)').get(ben.id, eve.id).n === 0);
  check('Secret columns by name', (await ask('SELECT pw_hash FROM users')).error === 'hidden-column');
  const all = JSON.stringify([await ask('SELECT * FROM users'), await ask('SELECT * FROM sessions'), await ask('SELECT * FROM tokens')]);
  check('Secret columns with *', !/pbkdf2-/.test(all) && !db.prepare('SELECT token_hash FROM sessions').all().some((s) => all.includes(s.token_hash)));
}

// ---- Requests from other sites
check('Foreign requests refused', (await admin.call('DELETE', `admin/users/${eve.id}`, undefined, { Origin: 'https://evil.example' })).status === 403 && (await admin.call('PATCH', `admin/users/${eve.id}`, { library: 1 }, { 'X-Beroea': '0' })).status === 403);

// ---- In the browser: Ben sees nothing, then it is opened for him while he looks at the page, and closed again
const b = await browser('admin-ben', { cookie: ben.cookie, now: '2027-02-09T06:40' });
await b.size(390, 844);
const seen = [];
b.on('Network.requestWillBeSent', (e) => seen.push(e.request.url));
const tabs = () => b.evaluate(`[...document.querySelectorAll('nav .tab')].map((a) => a.getAttribute('href')).join()`);
const where = () => b.evaluate('location.pathname');
const until = async (what, ms = 5000) => {
  for (const t0 = Date.now(); Date.now() - t0 < ms; ) {
    if (await what()) return true;
    await sleep(60);
  }
  return false;
};
const NORMAL = '/,/plan,/group,/review,/settings';
for (const p of ['/admin', '/library', '/library/check-sample', '/library/gen']) {
  await b.go(p);
  check(`Ben: ${p} leads to the first page`, (await until(async () => (await where()) === '/')) && (await tabs()) === NORMAL, await where());
}
for (const p of ['/', '/settings', '/review', '/group']) {
  await b.go(p);
  const html = await b.evaluate('document.documentElement.outerHTML');
  const word = new RegExp(`${about.name}|/library|/admin|Verwaltung`, 'i').exec(html.replace(/<style[\s\S]*?<\/style>/g, ''))?.[0];
  check(`Ben: nothing on ${p}`, !word && (await tabs()) === NORMAL, word);
}
await b.evaluate(`document.querySelector('nav a[href="/"]').click()`);
check('Ben: no part of it was loaded', !seen.some((u) => /\/(Admin|Library)|api\/(admin|library)/.test(u)), seen.find((u) => /\/(Admin|Library)|api\/(admin|library)/.test(u)));
{
  await admin.call('PATCH', `admin/users/${ben.id}`, { library: 1 });
  check('Opened: the menu shows it at once', await until(async () => (await tabs()).includes('/library')), await tabs());
  check('Opened: but not the admin area', !(await tabs()).includes('/admin') && !('admin' in (await state(ben)).me));
  check('Opened: the state says what it is called', JSON.stringify((await state(ben)).me.library) === JSON.stringify(about));
  const r = await ben.call('GET', `library/check-sample?v=${about.v}`);
  check('Opened: stored in parts, sent as one', r.json?.text === 'first and second' && /private/.test(r.headers.get('cache-control')) && /immutable/.test(r.headers.get('cache-control')));
  check('Opened: another version is not kept', /no-cache/.test((await ben.call('GET', 'library/check-sample?v=old')).headers.get('cache-control')));
  check('Opened: strange names', (await Promise.all(['library/..%2Fabout', "library/a' OR 1=1", 'library/a/b/c', 'library/'].map((p) => ben.call('GET', p)))).every((x) => x.status === 404));
  check('Opened: Eve still gets nothing', (await eve.call('GET', 'library/check-sample')).status === 404);
  if (had) {
    await b.click('nav a[href="/library"]');
    check('Opened: the page is there', await until(async () => (await b.evaluate(`document.querySelectorAll('.books a').length`)) === 66), `${await b.evaluate(`document.querySelectorAll('.books a').length`)} books`);
  } else note('No real content stored, the page itself was not looked at');
  await sleep(800);
  check('Opened: no errors on the page', b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
  await admin.call('PATCH', `admin/users/${ben.id}`, { library: 0 });
  check('Closed: gone from the menu, and back on the first page', await until(async () => (await tabs()) === NORMAL && (await where()) === '/'), `${await where()} ${await tabs()}`);
  check('Closed: the server gives nothing any more', (await ben.call('GET', `library/check-sample?v=${about.v}`)).status === 404 && !('library' in (await state(ben)).me));
}
// Pictures that were on their way when it was closed are refused, as they should be.
const wrong = b.errors.filter((e) => !(e.includes('404') && e.includes('/api/library/')));
check('No errors on the page', wrong.length === 0, wrong.slice(0, 3).join(' | '));
b.close();

// ---- Deleting
await admin.call('DELETE', `admin/users/${ben.id}`);
await admin.call('DELETE', `admin/users/${eve.id}`);
check('Deleted accounts are gone', (await state(ben)).me === null && db.prepare('SELECT COUNT(*) AS n FROM users WHERE id IN (?, ?)').get(ben.id, eve.id).n === 0);
check('With everything that belongs to them', ['ticks', 'quiz', 'sessions', 'tokens', 'members', 'readings', 'own_books', 'pictures'].every((t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id IN (?, ?)`).get(ben.id, eve.id).n === 0));
db.prepare("DELETE FROM library WHERE id = 'check-sample'").run();
if (!had) db.prepare("DELETE FROM library WHERE id = 'about'").run();
note(BASE);
done();
