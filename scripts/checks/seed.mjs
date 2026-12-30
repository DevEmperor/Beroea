// Fills the local database with made-up people who read together, for looking at the pages and for the
// other checks. Run it once against a fresh local database:
//   rm -rf .wrangler/state && npm run db:migrate:local && npm run dev   (and then, next to it)
//   node scripts/checks/seed.mjs
import { readFileSync } from 'node:fs';
import { client, LOCAL, PASSWORD, PEOPLE } from './cdp.mjs';

if (!LOCAL) throw new Error('Only for the local server');
const people = [];
for (const [i, p] of PEOPLE.entries()) {
  const c = client();
  const call = c.call;
  c.call = (m, path, body) => call(m, path, body, { 'CF-Connecting-IP': `10.0.0.${i + 1}` });
  const r = await c.call('POST', 'auth/register', { email: p.email, name: p.name, password: PASSWORD, color: p.color, consent: true });
  if (r.status !== 200) throw new Error(`${p.name}: ${r.status} ${r.text}`);
  people.push(c);
}
const [jonas, miriam, tobias, lea, max, hanna] = people;

// Everyone who joins takes over the beginning of whoever runs the group: January 2027.
const START = 2027 * 12;
await jonas.call('POST', 'sync', { prefs: { value: { start: START }, at: Date.now() } });
const { json: g } = await jonas.call('POST', 'groups', { name: 'Hauskreis Mitte' });
const code = (await jonas.call('GET', 'state')).json.groups[0].invite;
for (const c of [miriam, tobias, lea, max]) await c.call('POST', `invites/${code}`);

// As if it were the 9th of February 2027: 0-14 is January, 15-29 February.
const HOUR = 3_600_000;
const now = Date.now();
const date = (day, late = 0) => `2027-${day < 15 ? '01' : '02'}-${String((day % 15) + 1 + late).padStart(2, '0')}`;
const ticks = (days, last, late) => days.map((d, i) => [d, 1, now - last - (days.length - 1 - i) * 60_000, date(d, late?.(d) ?? 0)]);
const range = (a, b, except = []) => Array.from({ length: b - a }, (_, i) => a + i).filter((d) => !except.includes(d));

await jonas.call('POST', 'sync', {
  ticks: ticks(range(0, 23, [11, 13, 19]), 20 * HOUR, (d) => (d % 5 === 3 ? 1 : 0)),
  quiz: range(0, 22, [4, 9, 11, 13, 15, 19]).map((d, i) => [d, 2 + (i % 3 ? 1 : 2), 4, now - 100_000 + i]),
  own: [{ id: 'own-galater', title: 'Galater', book: 47, total: 6, read: 3, active: 1, deleted: 0, created: now - HOUR, finished: null, at: now - HOUR }],
  prefs: { value: { startMonth: 0, hints: ['start', 'tool', 'steps-away'] }, at: now },
});
await miriam.call('POST', 'sync', { ticks: ticks(range(0, 23), 22 * HOUR), quiz: range(0, 20).map((d) => [d, 3, 4, now]) });
await tobias.call('POST', 'sync', { ticks: ticks(range(0, 24), 0.7 * HOUR), quiz: range(0, 24).map((d) => [d, d % 4 ? 3 : 4, 4, now]) });
await lea.call('POST', 'sync', { ticks: ticks(range(0, 17, [3, 8]), 60 * HOUR) });
await max.call('PATCH', 'me', { share: 0 });
// Hanna reads alone and began a year earlier: she is in her second year, with a few readings left open.
const long = (d) => `${2026 + Math.floor(d / 180)}-${String((Math.floor(d / 15) % 12) + 1).padStart(2, '0')}-${String((d % 15) + 1).padStart(2, '0')}`;
await hanna.call('POST', 'sync', {
  ticks: range(0, 203, [98, 99, 187]).map((d, i, all) => [d, 1, now - 20 * HOUR - (all.length - i) * 60_000, long(d)]),
  quiz: range(0, 200).filter((d) => d % 3).map((d) => [d, d % 4 ? 3 : 4, 4, now]),
  prefs: { value: { start: START - 12, startMonth: 0, hints: ['start', 'tool', 'steps-away'] }, at: now },
});
// Three of them have a picture (drawn), the others show their letter.
for (const [c, name] of [[jonas, 'jonas'], [miriam, 'miriam'], [tobias, 'tobias']]) {
  const r = await c.call('PUT', 'me/picture', new Uint8Array(readFileSync(new URL(`faces/${name}.jpg`, import.meta.url))));
  if (r.status !== 200) throw new Error(`Picture of ${name}: ${r.status} ${r.text}`);
}
await miriam.call('POST', 'reading', { day: 23 });
console.log(`Group ${g.group}, invitation /invite/${code}`);
