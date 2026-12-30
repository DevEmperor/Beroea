import { suggestedStart } from '../shared/plan.ts';
import { LIMITS, type Library, type Me } from '../shared/types.ts';
import { channel, publish } from './channel.ts';
import { checkCode, provenTicket, sendCode, useProvenTicket } from './codes.ts';
import { accountMail, sendMail, type MailKind } from './email.ts';
import type { Env } from './env.ts';
import { joinGroup, leaveAllGroups } from './groups.ts';
import { clientIp, daily, dailyByNetwork, rateLimit } from './limits.ts';
import { HttpError, DUMMY_HASH, hashPassword, json, localTime, parseCookies, randomId, randomToken, isLocal, readJson, sha256, str, validZone, verifyPassword } from './util.ts';

const COOKIE = 'beroea_session';
const DAY = 24 * 3600 * 1000;
const SESSION_MS = 180 * DAY;
const RENEW_BELOW_MS = 150 * DAY;

export interface User {
  id: string;
  email: string;
  pending_email: string | null;
  name: string;
  email_verified: number;
  has_password: 0 | 1;
  color: string;
  picture: string | null;
  share: 0 | 1;
  quiet: 0 | 1;
  n_start: 0 | 1;
  n_done: 0 | 1;
  n_remind: 0 | 1;
  remind_at: string;
  tz: string;
  plan_start: number;
  start_month: number;
  prefs: string;
  prefs_at: number;
  created_at: number;
  /** `Library` as JSON when texts are opened for this account, null otherwise (see library.ts). */
  library: string | null;
}
/** Everything but the password hash, which leaves the database only where a password is checked. */
export const USER_COLUMNS =
  "u.id, u.email, u.pending_email, u.name, u.email_verified, u.pw_hash != '' AS has_password, u.color, u.picture, u.share, u.quiet, u.n_start, u.n_done, u.n_remind, u.remind_at, u.tz, u.plan_start, u.start_month, u.prefs, u.prefs_at, u.created_at, CASE WHEN u.library = 1 THEN (SELECT l.data FROM library l WHERE l.id = 'about') END AS library";

/** Whether the account runs the app. An address nobody has confirmed proves nothing. */
export function isAdmin(env: Env, u: Pick<User, 'email' | 'email_verified'>): boolean {
  if (!u.email_verified || !env.ADMIN_EMAILS) return false;
  return env.ADMIN_EMAILS.split(',').some((e) => e.trim().toLowerCase() === u.email.toLowerCase());
}

function cookie(req: Request, value: string, maxAgeSec: number): string {
  const secure = isLocal(new URL(req.url)) ? '' : '; Secure';
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

async function createSession(env: Env, req: Request, userId: string): Promise<string> {
  const token = randomToken();
  const t = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?)').bind(await sha256(token), userId, t, t + SESSION_MS, (req.headers.get('User-Agent') ?? '').slice(0, 200)),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(t),
  ]);
  return token;
}

export async function sessionHash(req: Request): Promise<string | null> {
  const token = parseCookies(req)[COOKIE];
  return token ? sha256(token) : null;
}

export async function getUser(req: Request, env: Env): Promise<User | null> {
  const hash = await sessionHash(req);
  if (!hash) return null;
  const row = await env.DB.prepare(`SELECT ${USER_COLUMNS}, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`)
    .bind(hash)
    .first<User & { expires_at: number }>();
  const t = Date.now();
  if (!row || row.expires_at < t) return null;
  if (row.expires_at - t < RENEW_BELOW_MS) await env.DB.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').bind(t + SESSION_MS, hash).run();
  const { expires_at: _, ...user } = row;
  return user;
}

export async function requireUser(req: Request, env: Env): Promise<User> {
  const u = await getUser(req, env);
  if (!u) throw new HttpError(401, 'unauthorized');
  return u;
}

export function publicMe(env: Env, u: User): Me {
  return {
    ...(isAdmin(env, u) ? { admin: true } : {}),
    ...(u.library ? { library: JSON.parse(u.library) as Library } : {}),
    id: u.id,
    email: u.email,
    name: u.name,
    color: u.color,
    picture: u.picture,
    emailVerified: !!u.email_verified,
    pendingEmail: u.pending_email,
    password: !!u.has_password,
    share: u.share,
    quiet: u.quiet,
    notify: { start: u.n_start, done: u.n_done, remind: u.n_remind, remindAt: u.remind_at, tz: u.tz },
    created: u.created_at,
  };
}

/** `help`: a password link whoever runs the app passes on by hand. It proves nothing about the address. */
type LinkKind = MailKind | 'help';
const TTL: Record<LinkKind, number> = { verify: 7 * DAY, email: 2 * DAY, reset: 3600 * 1000, help: DAY };

/** Makes a link of this kind. The one before stops working. */
export async function issueLink(env: Env, req: Request, kind: LinkKind, userId: string): Promise<string> {
  const token = randomToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM tokens WHERE (user_id = ? AND kind = ?) OR expires_at < ?').bind(userId, kind, Date.now()),
    env.DB.prepare('INSERT INTO tokens (token_hash, user_id, kind, expires_at) VALUES (?, ?, ?, ?)').bind(await sha256(token), userId, kind, Date.now() + TTL[kind]),
  ]);
  // The token stands behind the #, so it never reaches a server log.
  return `${env.APP_URL || new URL(req.url).origin}/${kind === 'reset' || kind === 'help' ? 'reset-password' : 'confirm'}#${token}`;
}

/** How long to wait before the same kind of link may be sent again. The earlier one stays valid. */
const PAUSE_MS = 2 * 60_000;

/** False if nothing was sent, because the same link has just gone out or the day's share is used up. */
async function sendLink(env: Env, req: Request, kind: MailKind, user: Pick<User, 'id' | 'name'>, to: string, opts: { again?: boolean } = {}): Promise<boolean> {
  if (opts.again) {
    const last = await env.DB.prepare('SELECT max(expires_at) AS at FROM tokens WHERE user_id = ? AND kind = ?').bind(user.id, kind).first<{ at: number | null }>();
    if (last?.at && last.at - TTL[kind] > Date.now() - PAUSE_MS) return false;
  }
  if (!(await daily(env, `mail:${user.id}`, LIMITS.emailsPerPersonAndDay)) || !(await dailyByNetwork(env, req, 'mail', LIMITS.emailsPerNetworkAndDay))) {
    console.warn('Too many e-mails today, not sending', kind);
    return false;
  }
  return sendMail(env, to, accountMail(kind, user.name, await issueLink(env, req, kind, user.id), env.SUPPORT_EMAIL), kind);
}

async function consumeToken(env: Env, token: unknown, kinds: LinkKind[]): Promise<{ userId: string; kind: LinkKind }> {
  const bad = () => new HttpError(400, 'invalid-token', 'The link is invalid or has expired');
  if (typeof token !== 'string' || token.length < 10 || token.length > 200) throw bad();
  const row = await env.DB.prepare('DELETE FROM tokens WHERE token_hash = ? RETURNING user_id, kind, expires_at')
    .bind(await sha256(token))
    .first<{ user_id: string; kind: LinkKind; expires_at: number }>();
  if (!row || row.expires_at < Date.now() || !kinds.includes(row.kind)) throw bad();
  return { userId: row.user_id, kind: row.kind };
}

const EMAIL_RE = /^[^\s@<>"(),:;[\]\\]+@[^\s@<>"(),:;[\]\\]+\.[^\s@<>"(),:;[\]\\.]{2,}$/;
export function checkEmail(v: unknown): string {
  const email = str(v, 'email', 3, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'invalid-email');
  return email;
}
function checkPassword(p: unknown): string {
  if (typeof p !== 'string' || p.length < 8 || p.length > 200) throw new HttpError(400, 'weak-password', 'Password needs at least 8 characters');
  return p;
}
async function checkOwnPassword(env: Env, user: User, password: unknown): Promise<void> {
  await rateLimit(env.AUTH_LIMIT, `password:${user.id}`);
  const row = await env.DB.prepare('SELECT pw_hash FROM users WHERE id = ?').bind(user.id).first<{ pw_hash: string }>();
  if (!row || !(await verifyPassword(String(password ?? '').slice(0, 200), row.pw_hash))) throw new HttpError(401, 'wrong-password');
}
/** Before anything serious: the password, or a code sent to the address of the account. */
async function checkOwner(env: Env, user: User, body: Record<string, unknown>, password: unknown): Promise<void> {
  if (body.ticket === undefined) return checkOwnPassword(env, user, password);
  if ((await checkCode(env, body.ticket, body.code)).toLowerCase() !== user.email.toLowerCase()) throw new HttpError(400, 'code-expired');
}
/**
 * With a new password everything handed out before is void: links in e-mails (also one that would move the
 * account to another address) and notifications. Devices still signed in register again by themselves.
 */
const forgetAccess = (env: Env, userId: string): D1PreparedStatement[] => [
  env.DB.prepare('DELETE FROM tokens WHERE user_id = ?').bind(userId),
  env.DB.prepare('DELETE FROM push_subs WHERE user_id = ?').bind(userId),
];
/** Ends every session of an account. */
export async function signOutEverywhere(env: Env, ctx: ExecutionContext, userId: string): Promise<void> {
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId), ...forgetAccess(env, userId)]);
  ctx.waitUntil(channel(env, userId).drop());
}
/** Deletes an account with all that belongs to it. Its groups go to whoever has been in them the longest. */
export async function removeAccount(env: Env, ctx: ExecutionContext, userId: string): Promise<void> {
  const mates = await leaveAllGroups(env, userId);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId),
    env.DB.prepare('DELETE FROM counters WHERE key IN (?, ?, ?)').bind(`mail:${userId}`, `sync:${userId}`, `picture:${userId}`),
  ]);
  ctx.waitUntil(Promise.all([publish(env, mates.filter((m) => m !== userId), [{ t: 'sync' }]), channel(env, userId).drop()]));
}
export const COLOR_RE = /^#[0-9a-f]{6}$/;

export async function handleAuth(req: Request, env: Env, ctx: ExecutionContext, path: string): Promise<Response> {
  const route = `${req.method} ${path}`;

  if (route === 'POST register') {
    const body = await readJson(req);
    // With a ticket from "code/check" the address is proven already, and no password is needed.
    const proven = body.ticket !== undefined;
    let email = proven ? '' : checkEmail(body.email);
    const name = str(body.name, 'name', 1, 40);
    const password = proven ? null : checkPassword(body.password);
    // What someone reads in the Bible says something about their faith, so it needs an explicit yes.
    if (body.consent !== true) throw new HttpError(400, 'no-consent');
    await rateLimit(env.AUTH_LIMIT, `register:${clientIp(req)}`);
    if (proven) email = await useProvenTicket(env, body.ticket);
    if (await env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first()) throw new HttpError(409, 'email-taken');
    if (!(await dailyByNetwork(env, req, 'register', LIMITS.accountsPerNetworkAndDay))) throw new HttpError(429, 'too-many-today');
    const color = typeof body.color === 'string' && COLOR_RE.test(body.color) ? body.color : '#c4252d';
    const user = { id: randomId(), name };
    // Can be changed in the settings. With an invitation the plan of the group counts (joinGroup).
    const tz = typeof body.tz === 'string' && body.tz.length < 60 && validZone(body.tz) ? body.tz : 'Europe/Berlin';
    const local = localTime(Date.now(), tz);
    const start = suggestedStart(local.y, local.m, local.d);
    try {
      await env.DB.prepare('INSERT INTO users (id, email, name, pw_hash, color, plan_start, prefs, tz, consent_at, created_at, email_verified) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9, ?10)')
        .bind(user.id, email, name, password === null ? '' : await hashPassword(password), color, start, JSON.stringify({ start }), tz, Date.now(), proven ? 1 : 0)
        .run();
    } catch (e) {
      // Two sign-ups with the same address at the same moment.
      if (String(e).includes('UNIQUE')) throw new HttpError(409, 'email-taken');
      throw e;
    }
    const token = await createSession(env, req, user.id);
    if (typeof body.invite === 'string') await joinGroup(env, user.id, body.invite).catch((e) => console.warn('Invitation not used', e));
    if (!proven) ctx.waitUntil(sendLink(env, req, 'verify', user, email));
    return json({ ok: true }, { headers: { 'Set-Cookie': cookie(req, token, SESSION_MS / 1000) } });
  }

  // Signing in without a password, and signing up: whether there is an account shows only after the right code.
  if (route === 'POST code') return json({ ticket: await sendCode(env, req, checkEmail((await readJson(req)).email)) });

  if (route === 'POST code/check') {
    const body = await readJson(req);
    await rateLimit(env.USER_LIMIT, `code-check:${clientIp(req)}`);
    const email = await checkCode(env, body.ticket, body.code);
    const user = await env.DB.prepare('SELECT id, email_verified FROM users WHERE email = ?').bind(email).first<{ id: string; email_verified: number }>();
    if (!user) return json({ ok: true, ticket: await provenTicket(env, email) });
    // The same as with a new password: whoever made an account with this address without confirming it may be
    // somebody else. Their password, their devices and their groups go, unless this is one of the devices.
    const doubtful = !user.email_verified && (await getUser(req, env))?.id !== user.id;
    const left = doubtful ? await leaveAllGroups(env, user.id) : [];
    if (doubtful) {
      await env.DB.batch([
        env.DB.prepare("UPDATE users SET pw_hash = '', pending_email = NULL, email_verified = 1 WHERE id = ?").bind(user.id),
        env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
        ...forgetAccess(env, user.id),
      ]);
      ctx.waitUntil(Promise.all([channel(env, user.id).drop(), publish(env, left.filter((m) => m !== user.id), [{ t: 'sync' }])]));
    } else if (!user.email_verified) await env.DB.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').bind(user.id).run();
    const token = await createSession(env, req, user.id);
    if (typeof body.invite === 'string') await joinGroup(env, user.id, body.invite).catch((e) => console.warn('Invitation not used', e));
    return json({ ok: true, unconfirmed: doubtful, leftGroups: left.length > 0 }, { headers: { 'Set-Cookie': cookie(req, token, SESSION_MS / 1000) } });
  }

  if (route === 'POST login') {
    const body = await readJson(req);
    const email = checkEmail(body.email);
    await rateLimit(env.AUTH_LIMIT, `login:${clientIp(req)}`);
    // Per address from everywhere: high enough that a stranger cannot lock someone out with wrong guesses.
    await rateLimit(env.USER_LIMIT, `login:${email}`);
    const row = await env.DB.prepare('SELECT id, pw_hash FROM users WHERE email = ?').bind(email).first<{ id: string; pw_hash: string }>();
    const ok = await verifyPassword(String(body.password ?? '').slice(0, 200), row?.pw_hash || DUMMY_HASH);
    if (!row || !ok) throw new HttpError(401, 'invalid-credentials');
    const token = await createSession(env, req, row.id);
    if (typeof body.invite === 'string') await joinGroup(env, row.id, body.invite).catch((e) => console.warn('Invitation not used', e));
    return json({ ok: true }, { headers: { 'Set-Cookie': cookie(req, token, SESSION_MS / 1000) } });
  }

  if (route === 'POST logout') {
    const user = await getUser(req, env);
    const hash = await sessionHash(req);
    if (hash) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run();
    if (user && hash) {
      const body = await readJson(req);
      // This browser no longer gets notifications for the account that has just left it.
      if (typeof body.endpoint === 'string') await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ? AND user_id = ?').bind(body.endpoint, user.id).run();
      ctx.waitUntil(channel(env, user.id).drop({ only: hash }));
    }
    return json({ ok: true }, { headers: { 'Set-Cookie': cookie(req, '', 0) } });
  }

  if (route === 'POST verify') {
    const { userId, kind } = await consumeToken(env, (await readJson(req)).token, ['verify', 'email']);
    if (kind === 'email') {
      // Swap in the new address, unless someone registered it meanwhile.
      const row = await env.DB.prepare('SELECT pending_email FROM users WHERE id = ?').bind(userId).first<{ pending_email: string | null }>();
      if (!row?.pending_email) throw new HttpError(400, 'invalid-token');
      if (await env.DB.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').bind(row.pending_email, userId).first()) throw new HttpError(409, 'email-taken');
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET email = pending_email, pending_email = NULL, email_verified = 1 WHERE id = ?').bind(userId),
        // Whatever was sent to the old address is void.
        env.DB.prepare('DELETE FROM tokens WHERE user_id = ?').bind(userId),
      ]);
    } else {
      await env.DB.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').bind(userId).run();
    }
    ctx.waitUntil(publish(env, [userId], [{ t: 'sync' }]));
    return json({ ok: true, changed: kind === 'email' });
  }

  if (route === 'POST request-reset') {
    const email = checkEmail((await readJson(req)).email);
    await rateLimit(env.AUTH_LIMIT, `reset:${clientIp(req)}`);
    await rateLimit(env.AUTH_LIMIT, `reset:${email}`);
    const user = await env.DB.prepare('SELECT id, name FROM users WHERE email = ?').bind(email).first<{ id: string; name: string }>();
    if (user) ctx.waitUntil(sendLink(env, req, 'reset', user, email, { again: true }));
    // Same answer either way, so the form does not reveal which addresses exist.
    return json({ ok: true });
  }

  if (route === 'POST reset') {
    const body = await readJson(req);
    const password = checkPassword(body.password);
    const { userId, kind } = await consumeToken(env, body.token, ['reset', 'help']);
    const proves = kind === 'reset' ? 1 : 0;
    // Nobody had confirmed this address, so someone else may have made the account and put it into a group
    // of their own. Whoever proves now that the address is theirs starts without groups.
    const before = await env.DB.prepare('SELECT email_verified FROM users WHERE id = ?').bind(userId).first<{ email_verified: number }>();
    const left = proves && before && !before.email_verified ? await leaveAllGroups(env, userId) : [];
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET pw_hash = ?, pending_email = NULL, email_verified = max(email_verified, ?) WHERE id = ?').bind(await hashPassword(password), proves, userId),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
      ...forgetAccess(env, userId),
    ]);
    ctx.waitUntil(Promise.all([channel(env, userId).drop(), publish(env, left.filter((m) => m !== userId), [{ t: 'sync' }])]));
    const token = await createSession(env, req, userId);
    return json({ ok: true, leftGroups: left.length > 0 }, { headers: { 'Set-Cookie': cookie(req, token, SESSION_MS / 1000) } });
  }

  // Everything below needs a signed-in person.
  const user = await requireUser(req, env);

  if (route === 'POST resend') {
    await rateLimit(env.AUTH_LIMIT, `mail:${user.id}`);
    if (!user.pending_email && user.email_verified) return json({ ok: true });
    const sent = user.pending_email ? await sendLink(env, req, 'email', user, user.pending_email, { again: true }) : await sendLink(env, req, 'verify', user, user.email, { again: true });
    if (!sent) throw new HttpError(429, 'mail-pause');
    return json({ ok: true });
  }

  if (route === 'POST email') {
    const body = await readJson(req);
    const email = checkEmail(body.email);
    if (email === user.email) throw new HttpError(400, 'same-email');
    await checkOwner(env, user, body, body.password);
    if (await env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first()) throw new HttpError(409, 'email-taken');
    if (user.email_verified) {
      await env.DB.prepare('UPDATE users SET pending_email = ? WHERE id = ?').bind(email, user.id).run();
      await sendLink(env, req, 'email', user, email);
    } else {
      // Not confirmed yet (a typo at sign-up): replace it directly and confirm the new one.
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET email = ?, pending_email = NULL WHERE id = ?').bind(email, user.id),
        env.DB.prepare('DELETE FROM tokens WHERE user_id = ?').bind(user.id),
      ]);
      await sendLink(env, req, 'verify', user, email);
    }
    ctx.waitUntil(publish(env, [user.id], [{ t: 'sync' }]));
    return json({ ok: true });
  }

  if (route === 'POST password') {
    const body = await readJson(req);
    // First what can be wrong with the new one, so a code is not used up in vain.
    const password = checkPassword(body.password);
    await checkOwner(env, user, body, body.current);
    const keep = (await sessionHash(req)) ?? '';
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET pw_hash = ?, pending_email = NULL WHERE id = ?').bind(await hashPassword(password), user.id),
      // Sign out all other devices.
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(user.id, keep),
      ...forgetAccess(env, user.id),
    ]);
    ctx.waitUntil(channel(env, user.id).drop({ keep }));
    return json({ ok: true });
  }

  if (route === 'DELETE account') {
    const body = await readJson(req);
    await checkOwner(env, user, body, body.password);
    await removeAccount(env, ctx, user.id);
    return json({ ok: true }, { headers: { 'Set-Cookie': cookie(req, '', 0) } });
  }

  throw new HttpError(404, 'not-found');
}
