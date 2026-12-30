// The area for whoever runs the app: accounts, groups and figures. Only for the accounts in ADMIN_EMAILS. Everyone
// else gets the same answer as for an address that is unknown.
import { cleanPrefs } from '../shared/clean.ts';
import { LIMITS, type AdminGroup, type AdminGroupDetail, type AdminStats, type AdminUser, type AdminUserDetail, type OwnBook, type Role } from '../shared/types.ts';
import { checkEmail, getUser, isAdmin, issueLink, removeAccount, signOutEverywhere } from './auth.ts';
import { publish } from './channel.ts';
import type { Env } from './env.ts';
import { groupMates, joinGroup, leaveGroup, membersOf } from './groups.ts';
import { HttpError, json, localTime, randomId, readJson, str } from './util.ts';

const DAY = 86_400_000;
const PAGE = 100;

/** What is typed into the search field, as a pattern that finds it anywhere. */
const anywhere = (q: string | null): string => `%${(q ?? '').trim().slice(0, 100).replace(/[\\%_]/g, '\\$&')}%`;

const LIST = `u.id, u.name, u.email, u.email_verified AS verified, u.color, u.picture, u.created_at AS created, u.last_at AS last, u.plan_start AS start, u.library,
  CASE WHEN u.days = '' THEN 0 ELSE length(u.days) - length(replace(u.days, ',', '')) + 1 END AS days,
  (SELECT COUNT(*) FROM members m WHERE m.user_id = u.id) AS groups,
  (SELECT MAX(s.created_at) FROM sessions s WHERE s.user_id = u.id) AS signedIn`;

/** What the stored texts are called, if there are any (see library.ts). */
const LIBRARY_NAME = "SELECT json_extract(data, '$.name') AS name FROM library WHERE id = 'about'";
const nameIn = (found: D1Result): string | null => (found.results[0] as { name: string } | undefined)?.name ?? null;

export async function handleAdmin(req: Request, env: Env, ctx: ExecutionContext, rest: string[]): Promise<Response> {
  const admin = await getUser(req, env);
  if (!admin || !isAdmin(env, admin)) throw new HttpError(404, 'not-found');
  const [area, id, sub, memberId] = rest;
  const url = new URL(req.url);
  const route = `${req.method} ${area ?? ''}${id ? '/:id' : ''}${sub ? `/${sub}` : ''}${memberId ? '/:member' : ''}`;
  const now = Date.now();
  /** The devices of these people fetch the state again. */
  const tell = (ids: Iterable<string>) => ctx.waitUntil(publish(env, ids, [{ t: 'sync' }]));

  if (route === 'GET stats') return json(await stats(env, now));

  // ---- Accounts
  if (route === 'GET users') {
    const q = anywhere(url.searchParams.get('q'));
    const from = Math.max(0, Math.floor(Number(url.searchParams.get('from')) || 0));
    const order = { new: 'u.created_at DESC', read: 'u.last_at DESC NULLS LAST, u.created_at DESC', name: 'u.name COLLATE NOCASE, u.id' }[url.searchParams.get('sort') ?? 'new'] ?? 'u.created_at DESC';
    const rows = await env.DB.prepare(`SELECT ${LIST} FROM users u WHERE u.name LIKE ?1 ESCAPE '\\' OR u.email LIKE ?1 ESCAPE '\\' ORDER BY ${order} LIMIT ${PAGE + 1} OFFSET ?2`).bind(q, from).all<AdminUser>();
    return json({ users: rows.results.slice(0, PAGE), more: rows.results.length > PAGE });
  }
  if (area === 'users' && id) {
    const user = await env.DB.prepare(`SELECT ${LIST} FROM users u WHERE u.id = ?`).bind(id).first<AdminUser>();
    if (!user) throw new HttpError(404, 'not-found');
    if (route === 'GET users/:id') return json(await userDetail(env, user, now));

    if (route === 'PATCH users/:id') {
      const body = await readJson(req);
      const set: Record<string, string | number> = {};
      if (body.name !== undefined) set.name = str(body.name, 'name', 1, 40);
      if (body.library === 0 || body.library === 1) set.library = body.library;
      if (body.email !== undefined || body.verified !== undefined) {
        // Otherwise a typo would lock everyone out of this area.
        if (id === admin.id) throw new HttpError(409, 'own-account');
        if (body.email !== undefined) set.email = checkEmail(body.email);
        if (body.verified === 0 || body.verified === 1) set.email_verified = body.verified;
      }
      const keys = Object.keys(set);
      if (!keys.length) throw new HttpError(400, 'invalid');
      if (set.email && (await env.DB.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').bind(set.email, id).first())) throw new HttpError(409, 'email-taken');
      await env.DB.batch([
        // Column names come from the list above, never from the request.
        env.DB.prepare(`UPDATE users SET ${keys.map((k) => `${k} = ?`).join(', ')}${set.email ? ', pending_email = NULL' : ''} WHERE id = ?`).bind(...keys.map((k) => set[k]), id),
        // Links that were sent to the address before are void.
        ...(set.email ? [env.DB.prepare('DELETE FROM tokens WHERE user_id = ?').bind(id)] : []),
      ]);
      tell(set.name ? await groupMates(env, id) : [id]);
      return json({ ok: true });
    }
    if (route === 'POST users/:id/link') return json({ link: await issueLink(env, req, 'help', id) });
    if (route === 'DELETE users/:id/sessions') {
      await signOutEverywhere(env, ctx, id);
      return json({ ok: true });
    }
    if (route === 'DELETE users/:id/picture') {
      await env.DB.batch([env.DB.prepare('DELETE FROM pictures WHERE user_id = ?').bind(id), env.DB.prepare('UPDATE users SET picture = NULL WHERE id = ?').bind(id)]);
      tell(await groupMates(env, id));
      return json({ ok: true });
    }
    if (route === 'DELETE users/:id') {
      // In the settings, where it asks for the password.
      if (id === admin.id) throw new HttpError(409, 'own-account');
      await removeAccount(env, ctx, id);
      return json({ ok: true });
    }
  }

  // ---- Groups
  if (route === 'GET groups') {
    const rows = await env.DB.prepare(
      `SELECT g.id, g.name, g.created_at AS created, (SELECT COUNT(*) FROM members m WHERE m.group_id = g.id) AS members,
              (SELECT u.name FROM members m JOIN users u ON u.id = m.user_id WHERE m.group_id = g.id AND m.role = 'owner' LIMIT 1) AS owner
       FROM groups g WHERE g.name LIKE ? ESCAPE '\\' ORDER BY g.created_at DESC LIMIT 300`,
    )
      .bind(anywhere(url.searchParams.get('q')))
      .all<AdminGroup>();
    return json({ groups: rows.results });
  }
  if (area === 'groups' && id) {
    const group = await env.DB.prepare('SELECT id, name, invite, created_at AS created FROM groups WHERE id = ?').bind(id).first<Pick<AdminGroupDetail, 'id' | 'name' | 'invite' | 'created'>>();
    if (!group) throw new HttpError(404, 'not-found');
    if (route === 'GET groups/:id') {
      const members = await env.DB.prepare(`SELECT ${LIST}, me.role, me.joined_at AS joined FROM members me JOIN users u ON u.id = me.user_id WHERE me.group_id = ? ORDER BY me.joined_at`).bind(id).all<AdminGroupDetail['members'][number]>();
      return json({ ...group, members: members.results } satisfies AdminGroupDetail);
    }
    const before = await membersOf(env, id);
    if (route === 'PATCH groups/:id') await env.DB.prepare('UPDATE groups SET name = ? WHERE id = ?').bind(str((await readJson(req)).name, 'name', 1, 60), id).run();
    else if (route === 'DELETE groups/:id') await env.DB.prepare('DELETE FROM groups WHERE id = ?').bind(id).run();
    else if (route === 'POST groups/:id/invite') await env.DB.prepare('UPDATE groups SET invite = ? WHERE id = ?').bind(randomId(22), id).run();
    else if (route === 'PUT groups/:id/members/:member') {
      if (!(await env.DB.prepare('SELECT 1 FROM users WHERE id = ?').bind(memberId).first())) throw new HttpError(404, 'not-found');
      await joinGroup(env, memberId, group.invite);
      return json({ ok: true });
    } else if (route === 'POST groups/:id/members/:member' && before.includes(memberId)) {
      // Whoever ran it before is a member like the others now.
      await env.DB.prepare("UPDATE members SET role = CASE WHEN user_id = ?1 THEN 'owner' ELSE 'member' END WHERE group_id = ?2").bind(memberId, id).run();
    } else if (route === 'DELETE groups/:id/members/:member' && before.includes(memberId)) {
      const m = await env.DB.prepare('SELECT role FROM members WHERE group_id = ? AND user_id = ?').bind(id, memberId).first<{ role: Role }>();
      await leaveGroup(env, id, memberId, m!.role);
    } else throw new HttpError(404, 'not-found');
    tell(before);
    return json({ ok: true });
  }

  // ---- Looking things up in the database
  if (route === 'POST query') return json(await query(env, str((await readJson(req)).sql, 'sql', 1, 4000)));

  throw new HttpError(404, 'not-found');
}

async function stats(env: Env, now: number): Promise<AdminStats> {
  // Every figure on its own, all in one go. The names are those of AdminStats.
  const figures: Record<Exclude<keyof AdminStats, 'bytes' | 'reading' | 'newest' | 'emailLimit' | 'libraryName'>, [sql: string, ...bind: unknown[]]> = {
    users: ['SELECT COUNT(*) AS n FROM users'],
    verified: ['SELECT COUNT(*) AS n FROM users WHERE email_verified = 1'],
    newWeek: ['SELECT COUNT(*) AS n FROM users WHERE created_at > ?', now - 7 * DAY],
    newMonth: ['SELECT COUNT(*) AS n FROM users WHERE created_at > ?', now - 30 * DAY],
    withoutPassword: ["SELECT COUNT(*) AS n FROM users WHERE pw_hash = ''"],
    pictures: ['SELECT COUNT(*) AS n FROM pictures'],
    library: ['SELECT COUNT(*) AS n FROM users WHERE library = 1'],
    everRead: ["SELECT COUNT(*) AS n FROM users WHERE days != ''"],
    readWeek: ['SELECT COUNT(*) AS n FROM users WHERE last_at > ?', now - 7 * DAY],
    readMonth: ['SELECT COUNT(*) AS n FROM users WHERE last_at > ?', now - 30 * DAY],
    ticks: ['SELECT COUNT(*) AS n FROM ticks WHERE done = 1'],
    quizzes: ['SELECT COUNT(*) AS n FROM quiz'],
    ownBooks: ["SELECT COUNT(*) AS n FROM own_books WHERE json_extract(data, '$.deleted') = 0"],
    groups: ['SELECT COUNT(*) AS n FROM groups'],
    grouped: ['SELECT COUNT(DISTINCT user_id) AS n FROM members'],
    sessions: ['SELECT COUNT(*) AS n FROM sessions WHERE expires_at > ?', now],
    pushDevices: ['SELECT COUNT(*) AS n FROM push_subs'],
    reminded: ['SELECT COUNT(*) AS n FROM users WHERE n_remind = 1'],
    emails: ['SELECT count AS n FROM email_quota WHERE month = ?', new Date(now).toISOString().slice(0, 7)],
  };
  const names = Object.keys(figures) as (keyof typeof figures)[];
  const [reading, newest, library, ...rows] = await env.DB.batch([
    // Whoever reads quietly was promised that nobody sees it. That goes for this page too.
    env.DB.prepare('SELECT u.id, u.name, u.color, u.picture, r.label, r.ends_at AS until FROM readings r JOIN users u ON u.id = r.user_id WHERE r.ends_at > ? AND r.quiet = 0 ORDER BY r.started_at DESC LIMIT 20').bind(now),
    env.DB.prepare(`SELECT ${LIST} FROM users u ORDER BY u.created_at DESC LIMIT 5`),
    env.DB.prepare(LIBRARY_NAME),
    ...names.map((k) => env.DB.prepare(figures[k][0]).bind(...figures[k].slice(1))),
  ]);
  return {
    ...(Object.fromEntries(names.map((k, i) => [k, (rows[i].results[0] as { n: number } | undefined)?.n ?? 0])) as Record<(typeof names)[number], number>),
    emailLimit: LIMITS.emailsPerMonth,
    libraryName: nameIn(library),
    bytes: rows[0].meta.size_after ?? 0,
    reading: reading.results as AdminStats['reading'],
    newest: newest.results as AdminStats['newest'],
  };
}

async function userDetail(env: Env, user: AdminUser, now: number): Promise<AdminUserDetail> {
  const { id } = user;
  const [more, groups, sessions, push, ticks, own, mails, library] = await env.DB.batch([
    env.DB.prepare(
      "SELECT pending_email, pw_hash != '' AS password, share, quiet, n_start, n_done, n_remind, remind_at, tz, prefs, consent_at, start_month, days, quiz_right, quiz_asked FROM users WHERE id = ?",
    ).bind(id),
    env.DB.prepare('SELECT g.id, g.name, m.role, m.joined_at AS joined, (SELECT COUNT(*) FROM members x WHERE x.group_id = g.id) AS members FROM members m JOIN groups g ON g.id = m.group_id WHERE m.user_id = ? ORDER BY m.joined_at').bind(id),
    env.DB.prepare('SELECT created_at AS created, expires_at AS expires, user_agent AS agent FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC').bind(id, now),
    env.DB.prepare('SELECT COUNT(*) AS n FROM push_subs WHERE user_id = ?').bind(id),
    env.DB.prepare('SELECT day, at, read_on FROM ticks WHERE user_id = ? AND done = 1 ORDER BY at DESC, day DESC LIMIT 8').bind(id),
    env.DB.prepare('SELECT data FROM own_books WHERE user_id = ? ORDER BY at DESC').bind(id),
    env.DB.prepare('SELECT n FROM counters WHERE on_date = ? AND key = ?').bind(localTime(now, 'UTC').date, `mail:${id}`),
    env.DB.prepare(LIBRARY_NAME),
  ]);
  const m = more.results[0] as {
    pending_email: string | null; password: 0 | 1; share: 0 | 1; quiet: 0 | 1; n_start: 0 | 1; n_done: 0 | 1; n_remind: 0 | 1; remind_at: string; tz: string; prefs: string; consent_at: number;
    start_month: number; days: string; quiz_right: number; quiz_asked: number;
  };
  return {
    ...user,
    pendingEmail: m.pending_email,
    password: !!m.password,
    consent: m.consent_at,
    share: m.share,
    quiet: m.quiet,
    notify: { start: m.n_start, done: m.n_done, remind: m.n_remind, remindAt: m.remind_at, tz: m.tz },
    prefs: cleanPrefs(JSON.parse(m.prefs || '{}')),
    startMonth: m.start_month,
    read: m.days ? m.days.split(',').map(Number) : [],
    quiz: [m.quiz_right, m.quiz_asked],
    inGroups: groups.results as AdminUserDetail['inGroups'],
    sessions: sessions.results as AdminUserDetail['sessions'],
    pushDevices: (push.results[0] as { n: number }).n,
    lastTicks: (ticks.results as { day: number; at: number; read_on: string }[]).map((t) => [t.day, t.at, t.read_on]),
    own: (own.results as { data: string }[]).map((o) => JSON.parse(o.data) as OwnBook).filter((o) => !o.deleted).map(({ title, read, total, active }) => ({ title, read, total, active })),
    emailsToday: (mails.results[0] as { n: number } | undefined)?.n ?? 0,
    libraryName: nameIn(library),
  };
}

/** Columns that stay hidden even here: whoever gets hold of this page must not get into accounts with them. */
const HIDDEN = /pw_hash|token_hash|ticket_hash|code_hash|p256dh|\bauth\b|endpoint/i;
const ROWS = 500;

/** One question to the database, and only a question. */
async function query(env: Env, text: string): Promise<{ columns: string[]; rows: unknown[][]; more: boolean }> {
  const sql = text.replace(/;\s*$/, '');
  if (!/^(select|with)\b/i.test(sql) || sql.includes(';')) throw new HttpError(400, 'read-only');
  if (HIDDEN.test(sql)) throw new HttpError(400, 'hidden-column');
  let found: Record<string, unknown>[];
  try {
    // As a part of another question nothing but a question is possible: "WITH … DELETE" is refused here.
    found = (await env.DB.prepare(`SELECT * FROM (\n${sql}\n) LIMIT ${ROWS + 1}`).all()).results;
  } catch (e) {
    throw new HttpError(400, 'bad-query', String((e as Error).message ?? e).replace(/^D1_ERROR: /, '').slice(0, 300));
  }
  const columns = Object.keys(found[0] ?? {});
  const cell = (k: string, v: unknown) => (HIDDEN.test(k) || (typeof v === 'string' && v.startsWith('pbkdf2-')) ? '•••' : Array.isArray(v) || v instanceof ArrayBuffer ? 'Datei' : typeof v === 'string' && v.length > 400 ? `${v.slice(0, 400)}…` : v);
  return { columns, rows: found.slice(0, ROWS).map((r) => columns.map((k) => cell(k, r[k]))), more: found.length > ROWS };
}
