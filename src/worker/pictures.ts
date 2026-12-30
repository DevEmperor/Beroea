// Profile pictures. The browser of the person makes a small square JPEG, only their groups get to see it.
import { LIMITS } from '../shared/types.ts';
import { isAdmin, publicMe, requireUser } from './auth.ts';
import { publish } from './channel.ts';
import type { Env } from './env.ts';
import { groupMates } from './groups.ts';
import { daily, rateLimit } from './limits.ts';
import { HttpError, joinBytes, json, randomId, readBytes } from './util.ts';

/** More than the app sends (320), but nothing that would fill the memory of the others. */
const MAX_SIDE = 512;

/**
 * The same picture without anything that is not the picture: place and time of a photo, thumbnails, comments.
 * The app sends none of this, but a request can come from elsewhere. Null if it is no small square JPEG.
 */
export function cleanJpeg(b: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const keep = [b.subarray(0, 2)];
  let measured = false;
  for (let i = 2; i + 4 <= b.length; ) {
    const marker = b[i + 1];
    const length = (b[i + 2] << 8) | b[i + 3];
    const end = i + 2 + length;
    if (b[i] !== 0xff || length < 2 || end > b.length) return null;
    // From here on it is the picture itself.
    if (marker === 0xda) {
      if (!measured) return null;
      return joinBytes([...keep, b.subarray(i)]);
    }
    if (marker >= 0xc0 && marker <= 0xc2) {
      const [height, width] = [(b[i + 5] << 8) | b[i + 6], (b[i + 7] << 8) | b[i + 8]];
      if (!width || width !== height || width > MAX_SIDE) return null;
      measured = true;
    }
    if (!(marker >= 0xe1 && marker <= 0xef) && marker !== 0xfe) keep.push(b.subarray(i, end));
    i = end;
  }
  return null;
}

/** PUT and DELETE /api/me/picture */
export async function handleMyPicture(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const user = await requireUser(req, env);
  if (req.method === 'PUT') {
    await rateLimit(env.USER_LIMIT, `picture:${user.id}`);
    const data = cleanJpeg(await readBytes(req, LIMITS.pictureBytes));
    if (!data) throw new HttpError(400, 'bad-picture');
    if (!(await daily(env, `picture:${user.id}`, LIMITS.picturesPerPersonAndDay))) throw new HttpError(429, 'too-many-today');
    user.picture = randomId(22);
    await env.DB.batch([
      env.DB.prepare('INSERT INTO pictures (id, user_id, data) VALUES (?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET id = excluded.id, data = excluded.data').bind(user.picture, user.id, data.buffer),
      env.DB.prepare('UPDATE users SET picture = ? WHERE id = ?').bind(user.picture, user.id),
    ]);
  } else if (req.method === 'DELETE') {
    user.picture = null;
    await env.DB.batch([env.DB.prepare('DELETE FROM pictures WHERE user_id = ?').bind(user.id), env.DB.prepare('UPDATE users SET picture = NULL WHERE id = ?').bind(user.id)]);
  } else throw new HttpError(405, 'method');
  ctx.waitUntil(groupMates(env, user.id).then((m) => publish(env, m, [{ t: 'sync' }])));
  return json({ ok: true, me: publicMe(env, user) });
}

/** GET /api/pictures/:id, for the person, everyone who shares a group with them, and whoever runs the app */
export async function handlePictures(req: Request, env: Env, id = ''): Promise<Response> {
  if (req.method !== 'GET') throw new HttpError(405, 'method');
  const user = await requireUser(req, env);
  const row = await env.DB.prepare(
    `SELECT p.data FROM pictures p WHERE p.id = ?1 AND (p.user_id = ?2 OR ?3
       OR EXISTS (SELECT 1 FROM members a JOIN members b ON b.group_id = a.group_id WHERE a.user_id = ?2 AND b.user_id = p.user_id))`,
  )
    .bind(id, user.id, isAdmin(env, user) ? 1 : 0)
    .first<{ data: number[] }>();
  if (!row) throw new HttpError(404, 'not-found');
  return new Response(new Uint8Array(row.data), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'private, max-age=2592000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cross-Origin-Resource-Policy': 'same-origin',
    },
  });
}
