import { LIMITS } from '../shared/types.ts';
import { codeMail, sendMail } from './email.ts';
import type { Env } from './env.ts';
import { clientIp, dailyByAddress, dailyByNetwork, rateLimit } from './limits.ts';
import { HttpError, randomToken, sha256 } from './util.ts';

/**
 * Six digits by e-mail. They count only together with the ticket that the asking browser got, and only for a
 * few tries. So they cannot be guessed, and a stranger who asks for codes does not disturb anyone.
 */
const CODE_MS = 15 * 60_000;
/** Time for name and consent after the code was right. */
const PROVEN_MS = 30 * 60_000;
const TRIES = 5;

const codeHash = (ticket: string, code: string) => sha256(`${ticket}:${code}`);

function randomCode(): string {
  const n = new Uint32Array(1);
  // The last incomplete million would make some codes more likely.
  do crypto.getRandomValues(n);
  while (n[0] >= 4_294_000_000);
  return String(n[0] % 1_000_000).padStart(6, '0');
}

const expired = () => new HttpError(400, 'code-expired', 'The code has expired');
const checkTicket = (v: unknown): string => {
  if (typeof v !== 'string' || v.length < 10 || v.length > 200) throw expired();
  return v;
};

/** Sends a code and returns the ticket. The answer is the same whether or not there is an account. */
export async function sendCode(env: Env, req: Request, email: string): Promise<string> {
  await rateLimit(env.AUTH_LIMIT, `code:${clientIp(req)}`);
  // Per address, from one network and from all of them: a stranger must not use up the share of the day.
  if (
    !(await dailyByNetwork(env, req, `code ${email}`, LIMITS.codesPerAddressAndNetwork)) ||
    !(await dailyByAddress(env, email, 'code', LIMITS.codesPerAddressAndDay)) ||
    !(await dailyByNetwork(env, req, 'mail', LIMITS.emailsPerNetworkAndDay))
  )
    throw new HttpError(429, 'too-many-codes');
  const ticket = randomToken();
  const code = randomCode();
  const hash = await sha256(ticket);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM codes WHERE expires_at < ?').bind(Date.now()),
    env.DB.prepare('INSERT INTO codes (ticket_hash, email, code_hash, expires_at) VALUES (?, ?, ?, ?)').bind(hash, email, await codeHash(ticket, code), Date.now() + CODE_MS),
  ]);
  if (!(await sendMail(env, email, codeMail(code, env.SUPPORT_EMAIL), 'code'))) {
    await env.DB.prepare('DELETE FROM codes WHERE ticket_hash = ?').bind(hash).run();
    throw new HttpError(503, 'mail-failed');
  }
  return ticket;
}

/** The address a right code belongs to. A code works once. */
export async function checkCode(env: Env, ticketGiven: unknown, given: unknown): Promise<string> {
  const ticket = checkTicket(ticketGiven);
  const code = typeof given === 'string' ? given.replace(/\s/g, '') : '';
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'wrong-code');
  const hash = await sha256(ticket);
  // Counted before it is compared, so many at the same moment do not get more tries.
  const row = await env.DB.prepare('UPDATE codes SET tries = tries + 1 WHERE ticket_hash = ? AND proven = 0 AND tries < ? AND expires_at > ? RETURNING code_hash, tries')
    .bind(hash, TRIES, Date.now())
    .first<{ code_hash: string; tries: number }>();
  if (!row) throw expired();
  if (row.code_hash !== (await codeHash(ticket, code))) throw new HttpError(400, row.tries >= TRIES ? 'code-used-up' : 'wrong-code');
  const used = await env.DB.prepare('DELETE FROM codes WHERE ticket_hash = ? AND proven = 0 RETURNING email').bind(hash).first<{ email: string }>();
  if (!used) throw expired();
  return used.email;
}

/** The address is proven, but nobody has an account with it: a ticket to make one. */
export async function provenTicket(env: Env, email: string): Promise<string> {
  const ticket = randomToken();
  await env.DB.prepare("INSERT INTO codes (ticket_hash, email, code_hash, proven, expires_at) VALUES (?, ?, '', 1, ?)").bind(await sha256(ticket), email, Date.now() + PROVEN_MS).run();
  return ticket;
}
export async function useProvenTicket(env: Env, ticket: unknown): Promise<string> {
  const row = await env.DB.prepare('DELETE FROM codes WHERE ticket_hash = ? AND proven = 1 RETURNING email, expires_at').bind(await sha256(checkTicket(ticket))).first<{ email: string; expires_at: number }>();
  if (!row || row.expires_at < Date.now()) throw expired();
  return row.email;
}
