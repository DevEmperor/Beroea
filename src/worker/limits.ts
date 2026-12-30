import type { Env, RateLimit } from './env.ts';
import { HttpError, sha256 } from './util.ts';

/** Slows down whoever asks too often within a minute. */
export async function rateLimit(limiter: RateLimit | undefined, key: string): Promise<void> {
  if (!limiter) return;
  const { success } = await limiter.limit({ key });
  if (!success) throw new HttpError(429, 'rate-limited', 'Too many attempts, please wait a minute');
}

/**
 * The network a request comes from. An ordinary IPv6 connection owns a whole /64, so counting single
 * addresses would count nothing.
 */
export function clientIp(req: Request): string {
  const ip = req.headers.get('CF-Connecting-IP') ?? 'local';
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const all = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return `${all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

const date = (at = Date.now()) => new Date(at).toISOString().slice(0, 10);

/** Counts something for today and says whether it is still within the limit. */
export async function daily(env: Env, key: string, limit: number, by = 1): Promise<boolean> {
  const row = await env.DB.prepare('INSERT INTO counters (on_date, key, n) VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET n = n + ?3 RETURNING n').bind(date(), key, by).first<{ n: number }>();
  return (row?.n ?? 0) <= limit;
}

/** The same for a network. Its address is not stored, only a hash that is different every day. */
export async function dailyByNetwork(env: Env, req: Request, what: string, limit: number): Promise<boolean> {
  // Part of `what` may be an e-mail address, so all of it goes into the hash.
  return daily(env, `net:${(await sha256(`${date()} ${what} ${clientIp(req)} ${env.VAPID_PRIVATE_KEY ?? ''}`)).slice(0, 24)}`, limit);
}

/** And for an e-mail address, which may belong to nobody here: also only as a hash of the day. */
export async function dailyByAddress(env: Env, email: string, what: string, limit: number): Promise<boolean> {
  return daily(env, `${what}:${(await sha256(`${date()} ${email} ${env.VAPID_PRIVATE_KEY ?? ''}`)).slice(0, 24)}`, limit);
}

export async function forgetCounters(env: Env, now: number): Promise<void> {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM counters WHERE on_date < ?').bind(date(now - 86_400_000)),
    // Among them addresses of people who have no account here.
    env.DB.prepare('DELETE FROM codes WHERE expires_at < ?').bind(now),
  ]);
}
