// The server from the outside: accounts, groups, syncing, and above all what nobody must be able to do.
// Makes its own people, so it may run again and again against the same local database.
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { BASE, client, LOCAL, PASSWORD, report, sleep } from './cdp.mjs';
import { codeFor, db } from './db.mjs';

if (!LOCAL) throw new Error('Only for the local server: it makes accounts');
const { check, done } = report();
const run = randomBytes(4).toString('hex');
let ip = 1;
/** A person with an address of their own, so the request limits of one do not hit the next. */
function person() {
  const c = client();
  const own = `10.${1 + Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${ip++}`;
  const call = c.call;
  c.call = (m, p, b, h = {}) => call(m, p, b, { 'CF-Connecting-IP': own, ...h });
  return c;
}
async function register(name, extra = {}) {
  const c = person();
  c.email = `${name.toLowerCase()}-${run}@example.com`;
  const r = await c.call('POST', 'auth/register', { email: c.email, name, password: PASSWORD, consent: true, ...extra });
  if (r.status !== 200) throw new Error(`register ${name}: ${r.status} ${r.text}`);
  c.me = (await c.call('GET', 'state')).json.me;
  return c;
}
if (!db) console.warn('Local database not found, links from e-mails are not checked');
const state = async (c) => (await c.call('GET', 'state')).json;

// ---- Accounts
{
  const g = person();
  check('Guest gets an empty state', (await g.call('GET', 'state')).json?.me === null);
  for (const [m, p, b] of [['POST', 'sync', {}], ['POST', 'reading', { day: 1 }], ['DELETE', 'reading'], ['PATCH', 'me', {}], ['POST', 'groups', { name: 'x' }], ['POST', 'push', {}], ['DELETE', 'auth/account', {}], ['POST', 'auth/password', {}], ['POST', 'auth/email', {}], ['POST', 'auth/resend']]) {
    const r = await g.call(m, p, b);
    check(`Guest: ${m} ${p} refused`, r.status === 401, `${r.status}`);
  }
  check('No consent, no account', (await g.call('POST', 'auth/register', { email: `x-${run}@example.com`, name: 'X', password: PASSWORD })).json?.error === 'no-consent');
  check('Short password refused', (await g.call('POST', 'auth/register', { email: `x-${run}@example.com`, name: 'X', password: 'short', consent: true })).status === 400);
  check('Broken address refused', (await g.call('POST', 'auth/register', { email: 'x@y', name: 'X', password: PASSWORD, consent: true })).status === 400);
}
const anna = await register('Anna');
const ben = await register('Ben');
const eve = await register('Eve');
{
  const r = await person().call('POST', 'auth/register', { email: anna.email.toUpperCase(), name: 'Other', password: PASSWORD, consent: true });
  check('Same address in capitals is taken', r.status === 409, r.text);
  const w = await person().call('POST', 'auth/login', { email: anna.email, password: 'wrong-password' });
  const u = await person().call('POST', 'auth/login', { email: `nobody-${run}@example.com`, password: 'wrong-password' });
  check('Wrong password and unknown address look the same', w.status === 401 && w.text === u.text);
  const a = await person().call('POST', 'auth/request-reset', { email: anna.email });
  const b = await person().call('POST', 'auth/request-reset', { email: `nobody-${run}@example.com` });
  check('Forgotten password reveals nothing', a.status === 200 && a.text === b.text);
  const login = await person().call('POST', 'auth/login', { email: anna.email, password: PASSWORD });
  const cookie = login.headers.get('set-cookie') ?? '';
  check('Cookie is HttpOnly and SameSite', /HttpOnly/.test(cookie) && /SameSite=Lax/.test(cookie), cookie.replace(/session=[^;]+/, 'session=…'));
  let limited = 0;
  const brute = person();
  for (let i = 0; i < 14; i++) if ((await brute.call('POST', 'auth/login', { email: `brute-${run}@example.com`, password: 'x' })).status === 429) limited++;
  check('Guessing passwords is slowed down', limited >= 3, `${limited} of 14 refused`);
  const s = await state(anna);
  check('State never contains secrets', !/pw_hash|token|p256dh/.test(JSON.stringify(s)));
}

// ---- Requests from other sites
{
  const r1 = await anna.call('POST', 'groups', { name: 'x' }, { 'X-Beroea': '0' });
  const r2 = await anna.call('POST', 'groups', { name: 'x' }, { Origin: 'https://evil.example' });
  check('Foreign requests refused', r1.status === 403 && r2.status === 403);
  const r3 = await fetch(`${BASE}/api/state`, { method: 'OPTIONS', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' } });
  check('No permission for other sites (CORS)', !r3.headers.get('access-control-allow-origin'), `${r3.headers.get('access-control-allow-origin')}`);
  const big = await anna.call('POST', 'sync', { ticks: [], junk: 'x'.repeat(300_000) });
  check('Oversized request refused', big.status === 413, `${big.status}`);
  const broken = await fetch(`${BASE}/api/sync`, { method: 'POST', headers: { 'X-Beroea': '1', 'Content-Type': 'application/json', Cookie: `beroea_session=${anna.cookie}` }, body: '{' });
  check('Broken JSON is a clean error', broken.status === 400 && !/stack|SyntaxError/i.test(await broken.text()));
}

// ---- Groups
const group = (await anna.call('POST', 'groups', { name: '  Test <b>group</b>  ' })).json.group;
const code = (await state(anna)).groups[0].invite;
{
  const g = person();
  const info = await g.call('GET', `invites/${code}`);
  check('Invitation shows name and first names', info.json.name === 'Test <b>group</b>' && info.json.people[0].name === 'Anna' && !('email' in info.json.people[0]));
  check('Invitation needs an account to join', (await g.call('POST', `invites/${code}`)).status === 401);
  check('Wrong invitation', (await ben.call('POST', 'invites/aaaaaaaaaaaaaaaaaaaaaa')).status === 404);
  check('Ben joins', (await ben.call('POST', `invites/${code}`)).status === 200);
  check('Joining twice is no error', (await ben.call('POST', `invites/${code}`)).status === 200);
  const s = await state(ben);
  check('Ben sees Anna without her address', s.groups[0].members.length === 2 && !JSON.stringify(s.groups).includes('@'));
}
{
  // Eve is in no group with them.
  for (const [m, p, b] of [['PATCH', `groups/${group}`, { name: 'Eve' }], ['DELETE', `groups/${group}`], ['POST', `groups/${group}/invite`], ['POST', `groups/${group}/leave`], ['DELETE', `groups/${group}/members/${anna.me.id}`], ['POST', `groups/${group}/members/${eve.me.id}`]]) {
    const r = await eve.call(m, p, b);
    check(`Outsider: ${m} ${p.replace(group, ':id').replace(anna.me.id, ':anna').replace(eve.me.id, ':eve')} refused`, r.status === 404, `${r.status}`);
  }
  for (const [m, p, b] of [['PATCH', `groups/${group}`, { name: 'Ben' }], ['DELETE', `groups/${group}`], ['POST', `groups/${group}/invite`], ['DELETE', `groups/${group}/members/${anna.me.id}`]]) {
    const r = await ben.call(m, p, b);
    check(`Member: ${m} ${p.replace(group, ':id').replace(anna.me.id, ':anna')} refused`, r.status === 403, `${r.status}`);
  }
  check('Member cannot make themselves owner', (await ben.call('POST', `groups/${group}/members/${ben.me.id}`)).status === 404);
  check('Group untouched', (await state(anna)).groups[0].name === 'Test <b>group</b>');
}

// ---- Syncing
const now = Date.now();
{
  await anna.call('POST', 'sync', { ticks: [[3, 1, now - 5000, '2027-01-04'], [4, 1, now - 4000, '2027-01-05']] });
  await anna.call('POST', 'sync', { ticks: [[3, 0, now - 9000, '2027-01-04']] });
  let s = await state(anna);
  check('An older change does not win', s.ticks.find((t) => t[0] === 3)[1] === 1);
  await anna.call('POST', 'sync', { ticks: [[3, 0, now - 1000, '2027-01-04']] });
  s = await state(anna);
  check('A later change wins', s.ticks.find((t) => t[0] === 3)[1] === 0);
  await anna.call('POST', 'sync', { ticks: [[5, 1, now + 9e9, '2027-01-06']] });
  s = await state(anna);
  check('A date in the future is brought back to now', s.ticks.find((t) => t[0] === 5)[2] <= Date.now() + 1000);
  await anna.call('POST', 'sync', { ticks: [[360, 1, now, '2027-01-01'], [-1, 1, now, '2027-01-01'], [1, 2, now, '2027-01-01'], ['1', 1, now, '2027-01-01'], [1, 1, now, "2027-01-01'; DROP TABLE users;--"], null, 7], user_id: ben.me.id, quiz: [[1, 9, 4, now], [2, 3, 4, now], [2, 4, 4, now + 1]] });
  s = await state(anna);
  check('Nonsense is dropped', s.ticks.length === 3 && s.quiz.length === 1 && s.quiz[0][1] === 3, JSON.stringify(s.quiz));
  check('Nobody can write for others', (await state(ben)).ticks.length === 0);
  await anna.call('POST', 'sync', { own: [{ id: 'own-shared-id', title: 'A'.repeat(200), book: 0, total: 50, read: 3, active: 1, deleted: 0, created: now, finished: null, at: now }] });
  await ben.call('POST', 'sync', { own: [{ id: 'own-shared-id', title: 'Ben', book: null, total: 5, read: 5, active: 1, deleted: 0, created: now, finished: now, at: now + 1000 }] });
  s = await state(anna);
  check('The same id for own books does not touch the other person', s.own[0].title === 'A'.repeat(80) && s.own[0].read === 3);
  await anna.call('POST', 'sync', { prefs: { value: { tool: 'evil', bibleserver: '../../x', youversion: '51', hints: ['ok', '<img>'], admin: true }, at: now } });
  s = await state(anna);
  check('Only known settings are kept', s.prefs.tool === 'bibleserver' && s.prefs.bibleserver === 'LUT' && s.prefs.youversion === '51' && s.prefs.hints.join() === 'ok' && !('admin' in s.prefs));
  const mate = (await state(ben)).groups[0].members.find((m) => m.id === anna.me.id);
  check('Ben sees the progress, but only the sum of the quiz', mate.bits.length > 20 && mate.quiz.join() === '3,4' && !('ticks' in mate));
}
{
  const r = await anna.call('PATCH', 'me', { name: 'Anna 2', email: 'evil@example.com', id: 'x', email_verified: 1, color: 'red;background:url(x)', notify: { remindAt: '99:99', tz: 'Nowhere/Land' } });
  const m = r.json.me;
  check('Only the known fields change', m.name === 'Anna 2' && m.email === anna.email && m.id === anna.me.id && !m.emailVerified && /^#[0-9a-f]{6}$/.test(m.color) && m.notify.remindAt === '06:30' && m.notify.tz === 'Europe/Berlin');
}

// ---- Profile pictures
{
  const face = new Uint8Array(readFileSync(new URL('faces/miriam.jpg', import.meta.url)));
  // The same picture with a comment, as a phone would add place and time.
  const secret = new TextEncoder().encode('taken at 50.6 N, 8.6 E');
  const photo = new Uint8Array([...face.slice(0, 2), 0xff, 0xe1, 0, secret.length + 2, ...secret, ...face.slice(2)]);
  const get = async (c, id) => {
    const r = await fetch(`${BASE}/api/pictures/${id}`, { headers: c.cookie ? { Cookie: `beroea_session=${c.cookie}` } : {} });
    return { status: r.status, headers: r.headers, bytes: new Uint8Array(await r.arrayBuffer()) };
  };
  check('Guest: PUT me/picture refused', (await person().call('PUT', 'me/picture', face)).status === 401);
  check('A picture without the header of the app is refused (CSRF)', (await anna.call('PUT', 'me/picture', face, { 'X-Beroea': '0' })).status === 403);
  const put = await anna.call('PUT', 'me/picture', photo);
  const id = put.json?.me.picture;
  check('Anna has a picture', put.status === 200 && /^\w{22}$/.test(id ?? ''), put.text.slice(0, 80));
  check('Ben is told of it', (await state(ben)).groups[0].members.find((m) => m.id === anna.me.id).picture === id);
  const seen = await get(ben, id);
  check('Ben sees it, without place and time', seen.status === 200 && Buffer.compare(seen.bytes, face) === 0, `${seen.status}, ${seen.bytes.length} bytes`);
  check('It is served as a picture and nothing else', seen.headers.get('content-type') === 'image/jpeg' && seen.headers.get('x-content-type-options') === 'nosniff' && /private/.test(seen.headers.get('cache-control')) && /sandbox/.test(seen.headers.get('content-security-policy')));
  check('Eve and guests do not see it', (await get(eve, id)).status === 404 && (await get(person(), id)).status === 401);
  check('The invitation does not show it', !JSON.stringify((await person().call('GET', `invites/${code}`)).json).includes(id));
  const html = new TextEncoder().encode('<script>alert(1)</script>');
  const huge = face.slice();
  const frame = huge.findIndex((x, i) => x === 0xff && [0xc0, 0xc2].includes(huge[i + 1]));
  huge.set([0xff, 0xff, 0xff, 0xff], frame + 5);
  const refused = [];
  for (const bad of [html, face.slice(0, 40), huge, new Uint8Array(0)]) refused.push((await anna.call('PUT', 'me/picture', bad)).status);
  refused.push((await anna.call('PUT', 'me/picture', new Uint8Array(200_000).fill(255))).status);
  check('Anything but a small JPEG is refused', refused.join() === '400,400,400,400,413', refused.join());
  const second = (await anna.call('PUT', 'me/picture', face)).json.me.picture;
  check('A new picture replaces the old one', second !== id && (await get(ben, id)).status === 404 && (await get(ben, second)).status === 200);
  check('And can be taken away again', (await anna.call('DELETE', 'me/picture')).json.me.picture === null && (await get(anna, second)).status === 404 && (await state(ben)).groups[0].members.every((m) => m.picture === null));
}

// ---- Reading now, live
const listen = async (c, headers = {}) => {
  const got = [];
  const ws = new WebSocket(`${BASE.replace('http', 'ws')}/api/live`, { headers: { Cookie: `beroea_session=${c.cookie}`, Origin: BASE, ...headers } });
  const ok = await new Promise((r) => {
    ws.onopen = () => r(true);
    ws.onerror = () => r(false);
  });
  ws.onmessage = (e) => got.push(JSON.parse(e.data));
  const closed = new Promise((r) => (ws.onclose = (e) => r(e.code)));
  return { ok, got, closed, ws };
};
{
  const b = await listen(ben);
  const e = await listen(eve);
  check('Live connection stands', b.ok && e.ok);
  check('Live connection refused for guests', !(await listen({ cookie: '' })).ok);
  check('Live connection refused for other sites', !(await listen(ben, { Origin: 'https://evil.example' })).ok);
  await sleep(200);
  check('Server names its version', b.got[0]?.t === 'hello' && /^\d+\.\d+\.\d+/.test(b.got[0].v));
  const t0 = Date.now();
  await anna.call('POST', 'reading', { day: 8, label: 'ignored' });
  while (!b.got.some((m) => m.t === 'reading') && Date.now() - t0 < 3000) await sleep(10);
  const m = b.got.find((x) => x.t === 'reading');
  check('Ben hears at once that Anna reads', m?.reading?.day === 8 && m.user === anna.me.id, `${Date.now() - t0} ms`);
  check('Ben sees it after opening the page as well', (await state(ben)).groups[0].members.find((x) => x.id === anna.me.id).reading?.day === 8);
  await anna.call('PATCH', 'me', { quiet: 1 });
  check('Quiet: the running reading disappears', (await state(ben)).groups[0].members.find((x) => x.id === anna.me.id).reading === null);
  check('Quiet: Anna herself still sees it', (await state(anna)).reading?.day === 8);
  await sleep(300);
  b.got.length = 0;
  await anna.call('POST', 'reading', { day: 9 });
  await anna.call('DELETE', 'reading');
  await sleep(400);
  check('Quiet: Ben hears nothing of the next one', b.got.length === 0, JSON.stringify(b.got));
  await anna.call('PATCH', 'me', { quiet: 0, share: 0 });
  await anna.call('POST', 'sync', { ticks: [[7, 1, Date.now(), '2027-01-08']] });
  await anna.call('POST', 'reading', { day: 9 });
  await sleep(400);
  const x = (await state(ben)).groups[0].members.find((y) => y.id === anna.me.id);
  check('Not shared: no progress, no reading, no quiz', x.bits === '' && x.last === null && x.lastOn === null && x.reading === null && x.startMonth === 0 && x.quiz.join() === '0,0' && !b.got.some((y) => y.t === 'tick' || y.t === 'reading'));
  await anna.call('PATCH', 'me', { share: 1 });
  check('Eve heard nothing at all', e.got.length === 1, JSON.stringify(e.got));
  b.got.length = 0;
  await anna.call('POST', 'sync', { ticks: [[10, 1, Date.now(), '2027-01-11']] });
  await sleep(400);
  const tick = b.got.find((y) => y.t === 'tick');
  check('Others hear which day, but not at what time it was ticked', tick?.ticks[0][0] === 10 && tick.ticks[0][2] === 0, JSON.stringify(tick));
  const bad = await anna.call('POST', 'reading', { label: 'x'.repeat(100) });
  check('Too long a title is refused', bad.status === 400);

  // Changing the password ends the other sessions and their connections.
  const other = person();
  await other.call('POST', 'auth/login', { email: ben.email, password: PASSWORD });
  const o = await listen(other);
  check('Wrong password: no change', (await ben.call('POST', 'auth/password', { current: 'nope-nope', password: 'another-password-1' })).status === 401);
  check('Password changed', (await ben.call('POST', 'auth/password', { current: PASSWORD, password: 'another-password-1' })).status === 200);
  check('The other device is signed out', (await other.call('GET', 'state')).json.me === null && (await sleep(300), o.got.some((m) => m.t === 'bye')));
  check('This one is not', (await state(ben)).me !== null && b.ws.readyState === 1);
  e.ws.close();
  b.ws.close();
}

// ---- Links from e-mails. The checks put their own into the local database, where only hashes are kept.
if (db) {
  const link = async (c, kind) => {
    const token = randomBytes(24).toString('base64url');
    db.prepare('INSERT INTO tokens (token_hash, user_id, kind, expires_at) VALUES (?, ?, ?, ?)').run(createHash('sha256').update(token).digest('hex'), c.me.id, kind, Date.now() + 3e6);
    return token;
  };
  const verified = (c) => db.prepare('SELECT email_verified AS v FROM users WHERE id = ?').get(c.me.id).v;
  const subs = (c) => db.prepare('SELECT count(*) AS n FROM push_subs WHERE user_id = ?').get(c.me.id).n;
  const sub = { endpoint: `https://fcm.googleapis.com/fcm/send/mail-${run}`, keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } };

  const cara = await register('Cara');
  const t1 = await link(cara, 'verify');
  check('Address confirmed', (await person().call('POST', 'auth/verify', { token: t1 })).status === 200 && verified(cara) === 1);
  check('A link works only once', (await person().call('POST', 'auth/verify', { token: t1 })).status === 400);
  check('A link for one thing does not work for another', (await person().call('POST', 'auth/reset', { token: await link(cara, 'verify'), password: 'taken-over-1' })).status === 400);

  // Someone knows the password and wants to move the account to an address of theirs.
  await cara.call('POST', 'push', sub);
  check('Moving to a new address waits for its confirmation', (await cara.call('POST', 'auth/email', { email: `thief-${run}@example.com`, password: PASSWORD })).status === 200 && (await state(cara)).me.email === cara.email);
  const theft = await link(cara, 'email');
  const back = person();
  check('Password reset signs in', (await back.call('POST', 'auth/reset', { token: await link(cara, 'reset'), password: 'back-in-my-hands-1' })).status === 200 && (await state(back)).me.id === cara.me.id);
  check('After it the other devices are signed out', (await state(cara)).me === null);
  check('After it an open change of address is void', (await person().call('POST', 'auth/verify', { token: theft })).status === 400 && (await state(back)).me.email === cara.email && (await state(back)).me.pendingEmail === null);
  check('After it no device gets notifications', subs(cara) === 0);
  await back.call('POST', 'push', sub);
  await back.call('POST', 'auth/password', { current: 'back-in-my-hands-1', password: PASSWORD });
  check('The same after changing the password', subs(cara) === 0);

  // An account made with someone else's address, already sitting in a group.
  const dora = await register('Dora', { invite: (await state(anna)).groups[0].invite });
  check('Signing up with an invitation joins the group', (await state(dora)).groups.length === 1);
  const real = person();
  const r = await real.call('POST', 'auth/reset', { token: await link(dora, 'reset'), password: 'this-is-my-address-1' });
  check('Whoever proves the address first starts without groups', r.json.leftGroups === true && (await state(real)).groups.length === 0);

  const wait = await register('Emil');
  await sleep(200);
  check('No second e-mail right after the first', (await wait.call('POST', 'auth/resend')).json?.error === 'mail-pause');
  await back.call('DELETE', 'auth/account', { password: PASSWORD });
  await real.call('DELETE', 'auth/account', { password: 'this-is-my-address-1' });
  await wait.call('DELETE', 'auth/account', { password: PASSWORD });
}

// ---- Codes from e-mails
if (db) {
  const ask = async (email, c = person()) => (await c.call('POST', 'auth/code', { email })).json?.ticket;
  const other = (code) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');
  const email = `fred-${run}@example.com`;
  const fred = person();
  const t1 = await ask(email);
  const c1 = codeFor(t1);
  check('The answer to a request does not show whether there is an account', typeof t1 === 'string' && typeof (await ask(anna.email)) === 'string');
  check('A wrong code is refused', (await fred.call('POST', 'auth/code/check', { ticket: t1, code: other(c1) })).json?.error === 'wrong-code');
  check('A right code with the ticket of another request, too', (await fred.call('POST', 'auth/code/check', { ticket: await ask(email), code: c1 })).status === 400);
  const first = await fred.call('POST', 'auth/code/check', { ticket: t1, code: c1 });
  check('A right code for a new address: not signed in yet', first.status === 200 && typeof first.json.ticket === 'string' && !fred.cookie);
  check('A code works once', (await person().call('POST', 'auth/code/check', { ticket: t1, code: c1 })).json?.error === 'code-expired');
  check('The proof is no code', (await person().call('POST', 'auth/code/check', { ticket: first.json.ticket, code: '000000' })).json?.error === 'code-expired');
  check('No consent, no account', (await fred.call('POST', 'auth/register', { ticket: first.json.ticket, name: 'Fred' })).json?.error === 'no-consent');
  check('A request alone is no proof', (await person().call('POST', 'auth/register', { ticket: await ask(email), name: 'Fred', consent: true })).json?.error === 'code-expired');
  const made = await fred.call('POST', 'auth/register', { ticket: first.json.ticket, name: 'Fred', consent: true, email: anna.email, invite: (await state(anna)).groups[0].invite });
  fred.me = (await state(fred)).me;
  check('With name and consent the account is there, with the address that was proven', made.status === 200 && fred.me.email === email && fred.me.emailVerified === true && fred.me.password === false);
  check('And in the group of the invitation', (await state(fred)).groups.length === 1);
  check('The proof works once', (await person().call('POST', 'auth/register', { ticket: first.json.ticket, name: 'Fred', consent: true })).json?.error === 'code-expired');
  check('No password opens an account without one', (await Promise.all(['', ' ', PASSWORD].map((password) => person().call('POST', 'auth/login', { email, password })))).every((r) => r.status === 401));

  const again = person();
  const t2 = await ask(email, again);
  check('Signing in with a code', (await again.call('POST', 'auth/code/check', { ticket: t2, code: codeFor(t2) })).status === 200 && (await state(again)).me.id === fred.me.id);
  check('The other device stays signed in', (await state(fred)).me !== null && (await state(fred)).groups.length === 1);

  const t3 = await ask(email);
  const c3 = codeFor(t3);
  // All at the same moment, so that nothing is gained by being fast.
  const guesses = await Promise.all(Array.from({ length: 12 }, () => person().call('POST', 'auth/code/check', { ticket: t3, code: other(c3) })));
  check('Five tries and no more', guesses.filter((r) => ['wrong-code', 'code-used-up'].includes(r.json?.error)).length === 5, guesses.map((r) => r.json?.error).join());
  check('Then the right one is of no use either', (await person().call('POST', 'auth/code/check', { ticket: t3, code: c3 })).json?.error === 'code-expired');
  const t4 = await ask(email);
  db.prepare('UPDATE codes SET expires_at = ? WHERE email = ?').run(Date.now() - 1, email);
  check('After a quarter of an hour it no longer works', (await person().call('POST', 'auth/code/check', { ticket: t4, code: codeFor(t4) })).json?.error === 'code-expired');
  const t5 = await ask(email);
  const c5 = codeFor(t5);
  const twice = await Promise.all([0, 1, 2].map(() => person().call('POST', 'auth/code/check', { ticket: t5, code: c5 })));
  check('The same code three times at once signs in once', twice.filter((r) => r.status === 200).length === 1, twice.map((r) => r.status).join());

  // Someone signed up with the address of another person, who then comes with a code.
  const fake = await register('Gina');
  await fake.call('POST', 'groups', { name: 'Trap' });
  const gina = person();
  const t6 = await ask(fake.email, gina);
  const r6 = await gina.call('POST', 'auth/code/check', { ticket: t6, code: codeFor(t6) });
  check('Whoever proves the address first gets the account without the groups', r6.json.unconfirmed === true && r6.json.leftGroups === true && (await state(gina)).groups.length === 0);
  check('And whoever made it is out, with the password as well', (await state(fake)).me === null && (await person().call('POST', 'auth/login', { email: fake.email, password: PASSWORD })).status === 401);

  // Without a password a code stands in for it.
  const proof = async (address = email) => {
    const ticket = await ask(address);
    return { ticket, code: codeFor(ticket) };
  };
  check('Nothing serious without a code', (await Promise.all([['POST', 'auth/password', { password: 'my-first-one-1' }], ['POST', 'auth/email', { email: `x-${run}@example.com` }], ['DELETE', 'auth/account', {}], ['DELETE', 'auth/account', { password: '' }]].map((r) => fred.call(...r)))).every((r) => r.status === 401));
  check('The code of another address does not count', (await fred.call('DELETE', 'auth/account', await proof(anna.email))).json?.error === 'code-expired');
  check('Changing the address with a code', (await fred.call('POST', 'auth/email', { email: `fred2-${run}@example.com`, ...(await proof()) })).status === 200 && (await state(fred)).me.pendingEmail === `fred2-${run}@example.com`);
  check('A short password does not use up the code', (await fred.call('POST', 'auth/password', { password: 'x', ...(await proof()) })).json?.error === 'weak-password');
  check('Choosing a password with a code', (await fred.call('POST', 'auth/password', { password: 'my-first-one-1', ...(await proof()) })).status === 200 && (await state(fred)).me.password === true);
  check('Then the password works', (await person().call('POST', 'auth/login', { email, password: 'my-first-one-1' })).status === 200);

  // One network cannot fill a mailbox, and what is kept about it says nothing.
  const pest = { 'CF-Connecting-IP': `10.250.${ip}.${Date.now() % 250}` };
  let sent = 0;
  for (let i = 0; i < 10; i++) if ((await client().call('POST', 'auth/code', { email: `victim-${run}@example.com` }, pest)).status === 200) sent++;
  check('Only a few codes a day to the same address', sent === 8, `${sent} of 10`);
  check('Counters contain no addresses', db.prepare("SELECT count(*) AS n FROM counters WHERE key LIKE '%@%'").get().n === 0);
  check('Codes and tickets are stored as hashes only', !db.prepare('SELECT * FROM codes').all().some((r) => [t1, t2, t3, c1, c3].some((s) => r.code_hash === s || r.ticket_hash === s)));
  check('Deleting the account with a code', (await fred.call('DELETE', 'auth/account', await proof())).status === 200 && (await state(fred)).me === null);
  await gina.call('DELETE', 'auth/account', await proof(fake.email));
}

// ---- Limits
{
  const same = (n) => ({ 'CF-Connecting-IP': `2001:db8:${run.slice(0, 4)}:7::${n}` });
  let limited = 0;
  for (let i = 1; i <= 14; i++) if ((await client().call('POST', 'auth/login', { email: `six${i}-${run}@example.com`, password: 'x' }, same(i))).status === 429) limited++;
  check('Changing the address within an IPv6 network does not help', limited >= 3, `${limited} of 14 refused`);
  const busy = await register('Busy');
  const many = Array.from({ length: 360 }, (_, i) => [i, 1, Date.now(), '2027-01-01']);
  let refused = 0;
  for (let i = 0; i < 10; i++) if ((await busy.call('POST', 'sync', { ticks: many })).json?.error === 'too-many-today') refused++;
  check('Saving in a loop ends for today', refused >= 1 && refused <= 3, `${refused} of 10 refused`);
  await busy.call('DELETE', 'auth/account', { password: PASSWORD });
}

// ---- Notifications
{
  const keys = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) };
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://169.254.169.254/latest', 'https://localhost/x1234', 'https://evil.example/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.example/x', 'https://user@evil.example/x'])
    check(`Push address refused: ${endpoint}`, (await anna.call('POST', 'push', { endpoint, keys })).status === 400);
  check('Known push service accepted', (await anna.call('POST', 'push', { endpoint: `https://fcm.googleapis.com/fcm/send/${run}`, keys })).status === 200);
  check('Test only to one of your own devices', (await ben.call('POST', 'push/test', { endpoint: `https://fcm.googleapis.com/fcm/send/${run}` })).status === 404);
  await ben.call('DELETE', 'push', { endpoint: `https://fcm.googleapis.com/fcm/send/${run}` });
  await anna.call('DELETE', 'push', { endpoint: `https://fcm.googleapis.com/fcm/send/${run}` });
}

// ---- Die Losungen
{
  const r = await person().call('GET', 'watchwords/2027-01');
  check('Losungen: a whole month', r.status === 200 && Object.keys(r.json.days ?? {}).length === 31 && r.json.days['2027-01-01'].length === 4, r.text.slice(0, 80));
  for (const p of ['2020-01', '2031-01', 'x', '2027-13', '..%2f..']) check(`Losungen: ${p} is no error of the server`, (await person().call('GET', `watchwords/${p}`)).status < 500);
}

// ---- Leaving, handing over, deleting
{
  const code2 = (await anna.call('POST', `groups/${group}/invite`), (await state(anna)).groups[0].invite);
  check('Old invitation no longer works', code2 !== code && (await eve.call('POST', `invites/${code}`)).status === 404);
  await eve.call('POST', `invites/${code2}`);
  check('Owner hands the group over', (await anna.call('POST', `groups/${group}/members/${ben.me.id}`)).status === 200 && (await state(ben)).groups[0].role === 'owner' && (await state(anna)).groups[0].role === 'member');
  check('And can no longer rename it', (await anna.call('PATCH', `groups/${group}`, { name: 'x' })).status === 403);
  check('Owner removes someone', (await ben.call('DELETE', `groups/${group}/members/${eve.me.id}`)).status === 200 && (await state(eve)).groups.length === 0);
  check('Who was removed cannot walk back in', (await eve.call('POST', `invites/${code2}`)).status === 404);
  const code3 = (await state(ben)).groups[0].invite;
  check('Wrong password: account stays', (await ben.call('DELETE', 'auth/account', { password: 'nope-nope' })).status === 401);
  check('Owner deletes the account', (await ben.call('DELETE', 'auth/account', { password: 'another-password-1' })).status === 200);
  const s = await state(anna);
  check('The group goes to whoever is there the longest', s.groups[0].role === 'owner' && s.groups[0].members.length === 1);
  check('The deleted session is dead', (await ben.call('GET', 'state')).json.me === null);
  await anna.call('POST', `groups/${group}/leave`);
  check('A group nobody is left in is gone', (await person().call('GET', `invites/${code3}`)).status === 404);
  await anna.call('POST', 'auth/logout', {});
  check('Signed out', (await anna.call('GET', 'state')).json.me === null);
  const again = person();
  await again.call('POST', 'auth/login', { email: anna.email, password: PASSWORD });
  await again.call('DELETE', 'auth/account', { password: PASSWORD });
  await eve.call('DELETE', 'auth/account', { password: PASSWORD });
}
done();
