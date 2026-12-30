import { iconPath } from '../shared/color.ts';
import { planAt } from '../shared/plan.ts';
import { LIMITS } from '../shared/types.ts';
import { requireUser, type User } from './auth.ts';
import type { Env } from './env.ts';
import { forgetCounters } from './limits.ts';
import { HttpError, json, localTime, readJson, str } from './util.ts';
import { allowedEndpoint, sendPush, type PushResult, type Subscription } from './webpush.ts';

/** What the service worker shows (src/sw.js). */
interface Notice {
  title: string;
  body: string;
  /** A later notice with the same tag replaces the earlier one. */
  tag: string;
  url: string;
  /** Label of the one button. */
  action?: string;
}

/** A device, with the colour its owner has chosen: the notice shows the icon in that colour. */
type Device = Subscription & { user_id: string; color: string };
const DEVICE = 'p.endpoint, p.p256dh, p.auth, p.user_id, u.color FROM push_subs p JOIN users u ON u.id = p.user_id';

async function deliver(env: Env, subs: Device[], notice: Notice, ttl: number): Promise<PushResult[]> {
  const results = await Promise.all(subs.map((s) => sendPush(env, s, { ...notice, icon: iconPath(s.color, '192.png') }, { ttl })));
  const gone = subs.filter((_, i) => results[i] === 'gone');
  if (gone.length) await env.DB.batch(gone.map((s) => env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(s.endpoint)));
  return results;
}

/** True the first time on this date, so nobody is told the same twice. */
async function firstToday(env: Env, userId: string, kind: string, date: string): Promise<boolean> {
  const r = await env.DB.prepare('INSERT OR IGNORE INTO announced (user_id, kind, on_date) VALUES (?, ?, ?)').bind(userId, kind, date).run();
  return r.meta.changes > 0;
}

/** Tells the group that someone starts ("start") or has finished ("done"): at most once a day each. */
export async function announce(
  env: Env,
  user: User,
  kind: 'start' | 'done',
  date: string,
  others: string[],
  notice: Notice & { until?: number; skipDay?: number | null },
): Promise<void> {
  if (!others.length || !env.VAPID_PRIVATE_KEY) return;
  if (!(await firstToday(env, user.id, kind, date))) return;
  const { until, skipDay, ...message } = notice;
  const rows = await env.DB.prepare(
    `SELECT ${DEVICE}
     WHERE p.user_id IN (SELECT value FROM json_each(?)) AND u.${kind === 'start' ? 'n_start' : 'n_done'} = 1
       AND NOT EXISTS (SELECT 1 FROM ticks t WHERE t.user_id = p.user_id AND t.day = ? AND t.done = 1)`,
  )
    .bind(JSON.stringify(others), skipDay ?? -1)
    .all<Device>();
  const ttl = until ? (until - Date.now()) / 1000 : 6 * 3600;
  await deliver(env, rows.results, message, ttl);
}

/** Runs every quarter of an hour: reminds everyone whose time has come and whose reading is still open. */
export async function remind(env: Env, now = Date.now()): Promise<number> {
  // What was announced last week is of no use any more.
  if (new Date(now).getUTCHours() === 2 && new Date(now).getUTCMinutes() < 15) {
    await env.DB.prepare('DELETE FROM announced WHERE on_date < ?').bind(new Date(now - 7 * 86_400_000).toISOString().slice(0, 10)).run();
    await forgetCounters(env, now);
  }
  if (!env.VAPID_PRIVATE_KEY) return 0;
  const users = await env.DB.prepare(
    'SELECT id, tz, remind_at, days, plan_start, start_month FROM users u WHERE n_remind = 1 AND EXISTS (SELECT 1 FROM push_subs p WHERE p.user_id = u.id)',
  ).all<{ id: string; tz: string; remind_at: string; days: string; plan_start: number; start_month: number }>();
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  let sent = 0;
  for (const u of users.results) {
    const local = localTime(now, u.tz);
    const late = minutes(local.time) - minutes(u.remind_at);
    // A run that comes late still counts, but nobody is reminded hours after the time they chose.
    if (late < 0 || late >= 60) continue;
    const info = planAt(u.plan_start, local.y, local.m, local.d);
    if (!info.day || info.month < u.start_month || u.days.split(',').includes(String(info.day.id))) continue;
    if (!(await firstToday(env, u.id, 'remind', local.date))) continue;
    const subs = await env.DB.prepare(`SELECT ${DEVICE} WHERE p.user_id = ?`).bind(u.id).all<Device>();
    const m = info.day.minutes;
    await deliver(env, subs.results, { title: info.day.title, body: `Deine Lesung für heute, etwa ${m} ${m === 1 ? 'Minute' : 'Minuten'}`, tag: 'remind', url: '/' }, 6 * 3600);
    sent++;
  }
  return sent;
}

export async function handlePush(req: Request, env: Env, rest: string[]): Promise<Response> {
  const user = await requireUser(req, env);
  const body = await readJson(req);
  if (req.method === 'POST' && rest[0] === 'test') {
    const subs = await env.DB.prepare(`SELECT ${DEVICE} WHERE p.user_id = ? AND p.endpoint = ?`).bind(user.id, String(body.endpoint ?? '')).all<Device>();
    if (!subs.results.length) throw new HttpError(404, 'no-device');
    const r = await deliver(env, subs.results, { title: 'Mitteilungen sind eingeschaltet', body: 'So sieht es aus, wenn jemand aus deiner Gruppe zu lesen beginnt', tag: 'test', url: '/' }, 300);
    if (!r.includes('ok')) throw new HttpError(502, 'push-failed');
    return json({ ok: true });
  }
  if (rest.length) throw new HttpError(404, 'not-found');

  const endpoint = str(body.endpoint, 'endpoint', 10, 1000);
  if (req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ? AND user_id = ?').bind(endpoint, user.id).run();
    return json({ ok: true });
  }
  if (req.method === 'POST') {
    if (!allowedEndpoint(endpoint)) throw new HttpError(400, 'invalid', 'Unknown push service');
    const keys = (body.keys ?? {}) as Record<string, unknown>;
    const p256dh = str(keys.p256dh, 'p256dh', 80, 100);
    const auth = str(keys.auth, 'auth', 20, 30);
    if (!/^[\w-]+=*$/.test(p256dh) || !/^[\w-]+=*$/.test(auth)) throw new HttpError(400, 'invalid');
    await env.DB.batch([
      // A browser that changes hands belongs to whoever signed in last.
      env.DB.prepare('INSERT INTO push_subs (endpoint, user_id, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth').bind(endpoint, user.id, p256dh, auth, Date.now()),
      env.DB.prepare('DELETE FROM push_subs WHERE user_id = ?1 AND endpoint NOT IN (SELECT endpoint FROM push_subs WHERE user_id = ?1 ORDER BY created_at DESC LIMIT ?2)').bind(user.id, LIMITS.pushDevices),
    ]);
    return json({ ok: true });
  }
  throw new HttpError(405, 'method');
}
