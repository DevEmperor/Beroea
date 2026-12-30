import { MONTHS, planAt } from '../shared/plan.ts';
import { LIMITS, type Role } from '../shared/types.ts';
import { requireUser } from './auth.ts';
import { publish } from './channel.ts';
import type { Env } from './env.ts';
import { clientIp, rateLimit } from './limits.ts';
import { HttpError, json, localTime, randomId, readJson, str } from './util.ts';

/** Everyone who shares a group with this person, including the person. */
export async function groupMates(env: Env, userId: string): Promise<string[]> {
  const rows = await env.DB.prepare('SELECT DISTINCT b.user_id FROM members a JOIN members b ON b.group_id = a.group_id WHERE a.user_id = ?').bind(userId).all<{ user_id: string }>();
  return [...new Set([userId, ...rows.results.map((r) => r.user_id)])];
}

export async function membersOf(env: Env, groupId: string): Promise<string[]> {
  const rows = await env.DB.prepare('SELECT user_id FROM members WHERE group_id = ?').bind(groupId).all<{ user_id: string }>();
  return rows.results.map((r) => r.user_id);
}

/** Whoever has been in the group the longest takes it over. A group nobody is left in goes. */
export async function leaveGroup(env: Env, groupId: string, userId: string, role: Role): Promise<void> {
  if (role === 'owner') {
    const heir = await env.DB.prepare('SELECT user_id FROM members WHERE group_id = ? AND user_id != ? ORDER BY joined_at LIMIT 1').bind(groupId, userId).first<{ user_id: string }>();
    if (heir) await env.DB.prepare("UPDATE members SET role = 'owner' WHERE group_id = ? AND user_id = ?").bind(groupId, heir.user_id).run();
    else await env.DB.prepare('DELETE FROM groups WHERE id = ?').bind(groupId).run();
  }
  await env.DB.prepare('DELETE FROM members WHERE group_id = ? AND user_id = ?').bind(groupId, userId).run();
}

/** Takes someone out of all their groups. Returns everyone who should hear of it, empty without groups. */
export async function leaveAllGroups(env: Env, userId: string): Promise<string[]> {
  const mine = await env.DB.prepare('SELECT group_id, role FROM members WHERE user_id = ?').bind(userId).all<{ group_id: string; role: Role }>();
  if (!mine.results.length) return [];
  const mates = await groupMates(env, userId);
  for (const m of mine.results) await leaveGroup(env, m.group_id, userId, m.role);
  return mates;
}

/**
 * Friends read the same on the same day. So whoever has not read anything yet begins when the person who
 * runs the group began. In a plan that is under way they start with the current month, the earlier ones do
 * not count as open.
 */
async function beginWith(env: Env, groupId: string, userId: string): Promise<void> {
  const owner = await env.DB.prepare("SELECT u.plan_start AS start FROM members m JOIN users u ON u.id = m.user_id WHERE m.group_id = ? AND m.role = 'owner'").bind(groupId).first<{ start: number }>();
  const me = await env.DB.prepare('SELECT tz, prefs, plan_start FROM users u WHERE id = ? AND NOT EXISTS (SELECT 1 FROM ticks t WHERE t.user_id = u.id AND t.done = 1)').bind(userId).first<{ tz: string; prefs: string; plan_start: number }>();
  if (!owner || !me || me.plan_start === owner.start) return;
  const now = Date.now();
  const local = localTime(now, me.tz);
  const startMonth = Math.min(MONTHS.length - 1, Math.max(0, planAt(owner.start, local.y, local.m, local.d).month));
  const prefs = JSON.stringify({ ...JSON.parse(me.prefs || '{}'), start: owner.start, startMonth });
  await env.DB.prepare('UPDATE users SET plan_start = ?, start_month = ?, prefs = ?, prefs_at = ? WHERE id = ?').bind(owner.start, startMonth, prefs, now, userId).run();
}

const INVITE_RE = /^[A-Za-z0-9]{16,32}$/;

/** Joins the group behind an invitation. Joining twice is no error. */
export async function joinGroup(env: Env, userId: string, code: string): Promise<string> {
  if (!INVITE_RE.test(code)) throw new HttpError(404, 'invalid-invite');
  const g = await env.DB.prepare('SELECT id, (SELECT COUNT(*) FROM members m WHERE m.group_id = g.id) AS n FROM groups g WHERE invite = ?').bind(code).first<{ id: string; n: number }>();
  if (!g) throw new HttpError(404, 'invalid-invite');
  if (await env.DB.prepare('SELECT 1 FROM members WHERE group_id = ? AND user_id = ?').bind(g.id, userId).first()) return g.id;
  if (g.n >= LIMITS.membersPerGroup) throw new HttpError(409, 'group-full');
  await checkGroupCount(env, userId);
  await env.DB.prepare("INSERT OR IGNORE INTO members (group_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)").bind(g.id, userId, Date.now()).run();
  await beginWith(env, g.id, userId);
  await publish(env, await membersOf(env, g.id), [{ t: 'sync' }]);
  return g.id;
}

async function checkGroupCount(env: Env, userId: string): Promise<void> {
  const mine = await env.DB.prepare('SELECT COUNT(*) AS n FROM members WHERE user_id = ?').bind(userId).first<{ n: number }>();
  if ((mine?.n ?? 0) >= LIMITS.groupsPerUser) throw new HttpError(409, 'too-many-groups');
}

export async function handleInvites(req: Request, env: Env, rest: string[]): Promise<Response> {
  const code = rest[0] ?? '';
  if (req.method === 'GET' && rest.length === 1) {
    await rateLimit(env.API_LIMIT, `invite:${clientIp(req)}`);
    if (!INVITE_RE.test(code)) throw new HttpError(404, 'invalid-invite');
    const g = await env.DB.prepare('SELECT id, name FROM groups WHERE invite = ?').bind(code).first<{ id: string; name: string }>();
    if (!g) throw new HttpError(404, 'invalid-invite');
    // First names and colours only: whoever has the link was invited, and wants to see by whom.
    const people = await env.DB.prepare('SELECT u.name, u.color FROM members m JOIN users u ON u.id = m.user_id WHERE m.group_id = ? ORDER BY m.joined_at LIMIT 12').bind(g.id).all<{ name: string; color: string }>();
    return json({ name: g.name, people: people.results.map((p) => ({ name: p.name.split(' ')[0], color: p.color })) });
  }
  if (req.method === 'POST' && rest.length === 1) {
    const user = await requireUser(req, env);
    return json({ ok: true, group: await joinGroup(env, user.id, code) });
  }
  throw new HttpError(404, 'not-found');
}

export async function handleGroups(req: Request, env: Env, ctx: ExecutionContext, rest: string[]): Promise<Response> {
  const user = await requireUser(req, env);
  const [groupId, action, memberId] = rest;

  if (req.method === 'POST' && !groupId) {
    const name = str((await readJson(req)).name, 'name', 1, 60);
    await checkGroupCount(env, user.id);
    const id = randomId();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO groups (id, name, invite, created_by, created_at) VALUES (?, ?, ?, ?, ?)').bind(id, name, randomId(22), user.id, Date.now()),
      env.DB.prepare("INSERT INTO members (group_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)").bind(id, user.id, Date.now()),
    ]);
    ctx.waitUntil(publish(env, [user.id], [{ t: 'sync' }]));
    return json({ ok: true, group: id });
  }

  const mine = await env.DB.prepare('SELECT role FROM members WHERE group_id = ? AND user_id = ?').bind(groupId ?? '', user.id).first<{ role: Role }>();
  if (!mine) throw new HttpError(404, 'not-found');
  const ownerOnly = () => {
    if (mine.role !== 'owner') throw new HttpError(403, 'forbidden');
  };
  const before = await membersOf(env, groupId);
  const done = () => {
    ctx.waitUntil(publish(env, before, [{ t: 'sync' }]));
    return json({ ok: true });
  };

  if (req.method === 'PATCH' && !action) {
    ownerOnly();
    const name = str((await readJson(req)).name, 'name', 1, 60);
    await env.DB.prepare('UPDATE groups SET name = ? WHERE id = ?').bind(name, groupId).run();
    return done();
  }
  if (req.method === 'DELETE' && !action) {
    ownerOnly();
    await env.DB.prepare('DELETE FROM groups WHERE id = ?').bind(groupId).run();
    return done();
  }
  if (req.method === 'POST' && action === 'invite') {
    // A new link, the old one stops working.
    ownerOnly();
    await env.DB.prepare('UPDATE groups SET invite = ? WHERE id = ?').bind(randomId(22), groupId).run();
    return done();
  }
  if (req.method === 'POST' && action === 'leave') {
    await leaveGroup(env, groupId, user.id, mine.role);
    return done();
  }
  if (action === 'members' && memberId && memberId !== user.id && before.includes(memberId)) {
    ownerOnly();
    if (req.method === 'DELETE') {
      // They know the invitation, so it changes as well. Otherwise they could simply walk back in.
      await env.DB.batch([
        env.DB.prepare('DELETE FROM members WHERE group_id = ? AND user_id = ?').bind(groupId, memberId),
        env.DB.prepare('UPDATE groups SET invite = ? WHERE id = ?').bind(randomId(22), groupId),
      ]);
      return done();
    }
    if (req.method === 'POST') {
      // Hand the group over.
      await env.DB.batch([
        env.DB.prepare("UPDATE members SET role = 'owner' WHERE group_id = ? AND user_id = ?").bind(groupId, memberId),
        env.DB.prepare("UPDATE members SET role = 'member' WHERE group_id = ? AND user_id = ?").bind(groupId, user.id),
      ]);
      return done();
    }
  }
  throw new HttpError(404, 'not-found');
}
