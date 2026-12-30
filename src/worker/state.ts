import { BOOKS, DAYS, FIRST_START, LAST_START, MONTHS, planAt, readingSpan, WPM } from '../shared/plan.ts';
import { DEFAULT_PREFS, LIMITS, packDays, type Group, type LiveMessage, type Member, type OwnBook, type Prefs, type QuizResult, type Reading, type Role, type State, type SyncRequest, type Tick } from '../shared/types.ts';
import { COLOR_RE, publicMe, requireUser, type User } from './auth.ts';
import { publish } from './channel.ts';
import type { Env } from './env.ts';
import { groupMates } from './groups.ts';
import { daily, rateLimit } from './limits.ts';
import { announce } from './push.ts';
import { HttpError, json, localTime, readJson, str, validZone } from './util.ts';

interface ReadingRow {
  user_id: string;
  day: number | null;
  label: string;
  minutes: number;
  started_at: number;
  ends_at: number;
  quiet: number;
}
const toReading = (r: ReadingRow): Reading => ({ day: r.day, label: r.label, minutes: r.minutes, from: r.started_at, until: r.ends_at });

/** Everything the app of one person needs. */
export async function loadState(env: Env, user: User): Promise<State> {
  const now = Date.now();
  const [ticks, own, quiz, reading, groups, members] = await env.DB.batch([
    env.DB.prepare('SELECT day, done, at, read_on FROM ticks WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT data FROM own_books WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT day, score, total, at FROM quiz WHERE user_id = ?').bind(user.id),
    env.DB.prepare('SELECT * FROM readings WHERE user_id = ? AND ends_at > ?').bind(user.id, now),
    env.DB.prepare('SELECT g.id, g.name, g.invite, m.role FROM members m JOIN groups g ON g.id = m.group_id WHERE m.user_id = ? ORDER BY m.joined_at').bind(user.id),
    env.DB.prepare(
      `SELECT m.group_id, m.role, m.joined_at, u.id, u.name, u.color, u.picture, u.share, u.plan_start, u.start_month, u.days, u.last_at, u.last_on, u.quiz_right, u.quiz_asked,
              r.day, r.label, r.minutes, r.started_at, r.ends_at, r.quiet
       FROM members a JOIN members m ON m.group_id = a.group_id JOIN users u ON u.id = m.user_id
       LEFT JOIN readings r ON r.user_id = u.id AND r.ends_at > ?2
       WHERE a.user_id = ?1 ORDER BY m.joined_at`,
    ).bind(user.id, now),
  ]);

  type MemberRow = ReadingRow & {
    group_id: string; role: Role; joined_at: number; id: string; name: string; color: string; picture: string | null; share: 0 | 1; plan_start: number; start_month: number;
    days: string; last_at: number | null; last_on: string | null; quiz_right: number; quiz_asked: number;
  };
  const byGroup = new Map<string, Member[]>();
  for (const r of members.results as unknown as MemberRow[]) {
    const open = r.share === 1 || r.id === user.id;
    const list = byGroup.get(r.group_id) ?? [];
    list.push({
      id: r.id,
      name: r.name,
      color: r.color,
      picture: r.picture,
      role: r.role,
      joined: r.joined_at,
      start: open ? r.plan_start : null,
      startMonth: open ? r.start_month : 0,
      share: r.share,
      bits: open ? packDays(r.days ? r.days.split(',').map(Number) : []) : '',
      last: open ? r.last_at : null,
      lastOn: open ? r.last_on : null,
      reading: r.label && ((r.share === 1 && !r.quiet) || r.id === user.id) ? toReading(r) : null,
      quiz: open ? [r.quiz_right, r.quiz_asked] : [0, 0],
    });
    byGroup.set(r.group_id, list);
  }

  return {
    me: publicMe(user),
    prefs: cleanPrefs(JSON.parse(user.prefs || '{}')),
    prefsAt: user.prefs_at,
    ticks: (ticks.results as { day: number; done: 0 | 1; at: number; read_on: string }[]).map((t): Tick => [t.day, t.done, t.at, t.read_on]),
    own: (own.results as { data: string }[]).map((o) => JSON.parse(o.data) as OwnBook),
    quiz: (quiz.results as { day: number; score: number; total: number; at: number }[]).map((q): QuizResult => [q.day, q.score, q.total, q.at]),
    reading: reading.results[0] ? toReading(reading.results[0] as unknown as ReadingRow) : null,
    groups: (groups.results as { id: string; name: string; invite: string; role: Role }[]).map((g): Group => ({ ...g, members: byGroup.get(g.id) ?? [] })),
    now,
    version: __APP_VERSION__,
    vapid: env.VAPID_PRIVATE_KEY ? (env.VAPID_PUBLIC_KEY ?? '') : '',
  };
}

const int = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const DATE_RE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Only known settings with sensible values, whatever was sent. */
export function cleanPrefs(v: Partial<Prefs> | null | undefined): Prefs {
  const p = { ...DEFAULT_PREFS };
  if (!v || typeof v !== 'object') return p;
  if (v.tool === 'bibleserver' || v.tool === 'youversion' || v.tool === 'own') p.tool = v.tool;
  if (typeof v.bibleserver === 'string' && /^[\p{L}0-9]{2,8}$/u.test(v.bibleserver)) p.bibleserver = v.bibleserver;
  if (typeof v.youversion === 'string' && /^\d{1,6}$/.test(v.youversion)) p.youversion = v.youversion;
  for (const k of ['watchword', 'videos', 'quiz'] as const) if (typeof v[k] === 'boolean') p[k] = v[k];
  if (int(v.start, FIRST_START, LAST_START)) p.start = v.start;
  if (int(v.startMonth, 0, MONTHS.length - 1)) p.startMonth = v.startMonth;
  if (int(v.seenMonth, -1, MONTHS.length)) p.seenMonth = v.seenMonth;
  if (Array.isArray(v.hints)) p.hints = [...new Set(v.hints.filter((h) => typeof h === 'string' && /^[a-z-]{1,30}$/.test(h)))].slice(0, 30);
  return p;
}

function cleanOwn(o: unknown, now: number): OwnBook | null {
  if (!o || typeof o !== 'object') return null;
  const b = o as OwnBook;
  if (typeof b.id !== 'string' || !/^[A-Za-z0-9-]{6,40}$/.test(b.id) || typeof b.title !== 'string' || !b.title.trim()) return null;
  if (!int(b.total, 1, 1500) || !int(b.read, 0, b.total) || !int(b.at, 1, 1e14)) return null;
  if (b.book !== null && !int(b.book, 0, BOOKS.length - 1)) return null;
  return {
    id: b.id,
    title: b.title.trim().slice(0, 80),
    book: b.book,
    total: b.total,
    read: b.read,
    active: b.active ? 1 : 0,
    deleted: b.deleted ? 1 : 0,
    created: int(b.created, 1, 1e14) ? b.created : now,
    finished: int(b.finished, 1, 1e14) ? b.finished : null,
    at: Math.min(b.at, now),
  };
}

/**
 * Takes what a device changed, also hours later: every entry carries the time it was made, and the later
 * one wins. Sending the same again changes nothing, so a device may repeat a request that got lost.
 */
export async function handleSync(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const user = await requireUser(req, env);
  await rateLimit(env.USER_LIMIT, `sync:${user.id}`);
  const body = await readJson<SyncRequest>(req, 256 * 1024);
  const now = Date.now();
  const clamp = (at: number) => Math.min(at, now);

  const ticks = (Array.isArray(body.ticks) ? body.ticks : [])
    .slice(0, 400)
    .filter((t): t is Tick => Array.isArray(t) && int(t[0], 0, DAYS.length - 1) && (t[1] === 0 || t[1] === 1) && int(t[2], 1, 1e14) && typeof t[3] === 'string' && DATE_RE.test(t[3]));
  const own = (Array.isArray(body.own) ? body.own : []).slice(0, LIMITS.ownBooks).map((o) => cleanOwn(o, now)).filter((o) => o !== null);
  const quiz = (Array.isArray(body.quiz) ? body.quiz : [])
    .slice(0, 400)
    .filter((q): q is QuizResult => Array.isArray(q) && int(q[0], 0, DAYS.length - 1) && int(q[2], 1, 20) && int(q[1], 0, q[2]) && int(q[3], 1, 1e14));

  // Every entry costs a row in the database. The whole plan twice over fits into a day, a loop does not.
  const entries = ticks.length + own.length + quiz.length + (body.prefs ? 1 : 0);
  if (entries && !(await daily(env, `sync:${user.id}`, LIMITS.changesPerPersonAndDay, entries))) throw new HttpError(429, 'too-many-today');

  const writes: D1PreparedStatement[] = [];
  for (const [day, done, at, on] of ticks) {
    writes.push(
      env.DB.prepare('INSERT INTO ticks (user_id, day, done, at, read_on) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET done = excluded.done, at = excluded.at, read_on = excluded.read_on WHERE excluded.at > ticks.at').bind(user.id, day, done, clamp(at), on),
    );
  }
  for (const [day, score, total, at] of quiz) {
    // The first try counts. Doing the quiz again is practice.
    writes.push(env.DB.prepare('INSERT INTO quiz (user_id, day, score, total, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(user.id, day, score, total, clamp(at)));
  }
  if (own.length) {
    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM own_books WHERE user_id = ?').bind(user.id).first<{ n: number }>();
    if ((count?.n ?? 0) < LIMITS.ownBooks) {
      for (const o of own) {
        writes.push(env.DB.prepare('INSERT INTO own_books (id, user_id, data, at) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET data = excluded.data, at = excluded.at WHERE excluded.at > own_books.at').bind(o.id, user.id, JSON.stringify(o), o.at));
      }
    }
  }
  let moved = false;
  if (body.prefs && int(body.prefs.at, 1, 1e14) && body.prefs.at > user.prefs_at) {
    const prefs = cleanPrefs({ ...JSON.parse(user.prefs || '{}'), ...body.prefs.value });
    user.prefs = JSON.stringify(prefs);
    user.prefs_at = clamp(body.prefs.at);
    moved = user.plan_start !== prefs.start || user.start_month !== prefs.startMonth;
    user.plan_start = prefs.start;
    user.start_month = prefs.startMonth;
    writes.push(env.DB.prepare('UPDATE users SET prefs = ?, prefs_at = ?, plan_start = ?, start_month = ? WHERE id = ? AND prefs_at < ?').bind(user.prefs, user.prefs_at, user.plan_start, user.start_month, user.id, user.prefs_at));
  }
  if (ticks.length || quiz.length) {
    writes.push(
      env.DB.prepare(
        `UPDATE users SET
           days = coalesce((SELECT group_concat(day) FROM ticks WHERE user_id = ?1 AND done = 1), ''),
           last_at = (SELECT max(at) FROM ticks WHERE user_id = ?1 AND done = 1),
           last_on = (SELECT max(read_on) FROM ticks WHERE user_id = ?1 AND done = 1),
           quiz_right = coalesce((SELECT sum(score) FROM quiz WHERE user_id = ?1), 0),
           quiz_asked = coalesce((SELECT sum(total) FROM quiz WHERE user_id = ?1), 0)
         WHERE id = ?1`,
      ).bind(user.id),
    );
  }

  // Finishing the day also ends "is reading".
  const running = await env.DB.prepare('SELECT * FROM readings WHERE user_id = ? AND ends_at > ?').bind(user.id, now).first<ReadingRow>();
  const finished = running && ((running.day !== null && ticks.some((t) => t[0] === running.day && t[1] === 1)) || (running.day === null && own.length > 0));
  if (finished) writes.push(env.DB.prepare('DELETE FROM readings WHERE user_id = ?').bind(user.id));
  if (writes.length) await env.DB.batch(writes);

  if (writes.length) {
    ctx.waitUntil(
      (async () => {
        const mates = await groupMates(env, user.id);
        const others = mates.filter((m) => m !== user.id);
        const mine: LiveMessage[] = [];
        const theirs: LiveMessage[] = [];
        if (ticks.length) {
          const m: LiveMessage = { t: 'tick', user: user.id, ticks: ticks.map((t) => [t[0], t[1], clamp(t[2]), t[3]]), last: now };
          mine.push(m);
          // The others hear which days, but not at what time each of them was ticked.
          const lastOn = ticks.reduce((d, t) => (t[1] && t[3] > d ? t[3] : d), '');
          if (user.share) theirs.push({ ...m, ticks: ticks.map((t) => [t[0], t[1], 0, lastOn]) });
        }
        if (finished) {
          mine.push({ t: 'reading', user: user.id, reading: null });
          // Nobody knew about a quiet one, so nobody hears that it is over.
          if (!running.quiet) theirs.push({ t: 'reading', user: user.id, reading: null });
        }
        if (own.length || quiz.length || body.prefs) mine.push({ t: 'sync' });
        if (user.share && (quiz.length || moved)) theirs.push({ t: 'sync' });
        await Promise.all([mine.length ? publish(env, [user.id], mine) : null, theirs.length ? publish(env, others, theirs) : null]);
        // Tell those who want to know, once a day, and only about the reading of today.
        const today = localTime(now, user.tz);
        const day = planAt(user.plan_start, today.y, today.m, today.d).day;
        if (user.share && !user.quiet && day && ticks.some((t) => t[0] === day.id && t[1] === 1)) {
          await announce(env, user, 'done', today.date, others, { title: `${user.name} hat gelesen`, body: day.title, tag: `done-${user.id}`, url: '/group' });
        }
      })(),
    );
  }
  return json(await loadState(env, user));
}

/** "Jetzt lesen" and its end. */
export async function handleReading(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const user = await requireUser(req, env);
  await rateLimit(env.USER_LIMIT, `reading:${user.id}`);
  const now = Date.now();

  if (req.method === 'DELETE') {
    const was = await env.DB.prepare('DELETE FROM readings WHERE user_id = ? RETURNING quiet').bind(user.id).first<{ quiet: number }>();
    ctx.waitUntil((was && !was.quiet ? groupMates(env, user.id) : Promise.resolve([user.id])).then((m) => publish(env, m, [{ t: 'reading', user: user.id, reading: null }])));
    return json({ ok: true, reading: null });
  }
  if (req.method !== 'POST') throw new HttpError(405, 'method');

  const body = await readJson(req);
  let day: number | null = null;
  let label: string;
  let minutes: number;
  if (int(body.day, 0, DAYS.length - 1)) {
    day = body.day;
    label = DAYS[day].title;
    minutes = Math.max(1, Math.round(DAYS[day].words / WPM));
  } else {
    label = str(body.label, 'label', 1, 80);
    minutes = int(body.minutes, 1, 60) ? body.minutes : 10;
  }
  const quiet = user.quiet || !user.share || body.quiet === true ? 1 : 0;
  const reading: Reading = { day, label, minutes, from: now, until: now + readingSpan(minutes) * 60_000 };
  await env.DB.prepare('INSERT INTO readings (user_id, day, label, minutes, started_at, ends_at, quiet) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET day = excluded.day, label = excluded.label, minutes = excluded.minutes, started_at = excluded.started_at, ends_at = excluded.ends_at, quiet = excluded.quiet')
    .bind(user.id, day, label, minutes, reading.from, reading.until, quiet)
    .run();
  ctx.waitUntil(
    (async () => {
      const others = (await groupMates(env, user.id)).filter((m) => m !== user.id);
      const m: LiveMessage = { t: 'reading', user: user.id, reading };
      await Promise.all([publish(env, [user.id], [m]), quiet ? null : publish(env, others, [m])]);
      if (quiet) return;
      const today = localTime(now, user.tz);
      await announce(env, user, 'start', today.date, others, {
        title: `${user.name} liest gerade`,
        body: `${label}, etwa ${minutes} ${minutes === 1 ? 'Minute' : 'Minuten'}`,
        tag: `start-${user.id}`,
        url: day === null ? '/' : `/?read=${day}`,
        action: day === null ? undefined : 'Mitlesen',
        until: reading.until,
        // Whoever has read the day already cannot join in any more.
        skipDay: day,
      });
    })(),
  );
  return json({ ok: true, reading });
}

/** Name, colour, visibility and notifications. */
export async function handleMe(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const user = await requireUser(req, env);
  if (req.method !== 'PATCH') throw new HttpError(405, 'method');
  const body = await readJson(req);
  const set: Record<string, string | number> = {};
  const flag = (v: unknown) => (v === 0 || v === 1 ? v : null);
  if (body.name !== undefined) set.name = str(body.name, 'name', 1, 40);
  if (typeof body.color === 'string' && COLOR_RE.test(body.color)) set.color = body.color;
  if (flag(body.share) !== null) set.share = flag(body.share)!;
  if (flag(body.quiet) !== null) set.quiet = flag(body.quiet)!;
  const n = body.notify as Record<string, unknown> | undefined;
  if (n && typeof n === 'object') {
    if (flag(n.start) !== null) set.n_start = flag(n.start)!;
    if (flag(n.done) !== null) set.n_done = flag(n.done)!;
    if (flag(n.remind) !== null) set.n_remind = flag(n.remind)!;
    if (typeof n.remindAt === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(n.remindAt)) set.remind_at = n.remindAt;
    if (typeof n.tz === 'string' && n.tz.length < 60 && validZone(n.tz)) set.tz = n.tz;
  }
  const keys = Object.keys(set);
  if (keys.length) {
    // Column names come from the list above, never from the request.
    await env.DB.prepare(`UPDATE users SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`)
      .bind(...keys.map((k) => set[k]), user.id)
      .run();
    Object.assign(user, set);
    // Switched to quiet in the middle of a reading: it disappears for the others at once.
    if (set.quiet === 1 || set.share === 0) await env.DB.prepare('UPDATE readings SET quiet = 1 WHERE user_id = ?').bind(user.id).run();
    const visible = keys.some((k) => ['name', 'color', 'share', 'quiet'].includes(k));
    ctx.waitUntil((visible ? groupMates(env, user.id) : Promise.resolve([user.id])).then((m) => publish(env, m, [{ t: 'sync' }])));
  }
  return json({ ok: true, me: publicMe(user) });
}
