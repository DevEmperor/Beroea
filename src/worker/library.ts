// Further texts and pictures from the table `library`. They do not come with the app: whoever runs it may store
// some, and opens them for single accounts in the admin area. For everyone else none of this exists, so they
// get the same answer as for any address that is unknown.
import type { Library } from '../shared/types.ts';
import { getUser } from './auth.ts';
import type { Env } from './env.ts';
import { HttpError, joinBytes, unb64 } from './util.ts';

const ID_RE = /^[a-z0-9-]{1,40}(\/[a-z0-9-]{1,40})?$/;

/** GET /api/library/:id */
export async function handleLibrary(req: Request, env: Env, id: string): Promise<Response> {
  const user = await getUser(req, env);
  if (!user?.library || req.method !== 'GET' || !ID_RE.test(id)) throw new HttpError(404, 'not-found');
  const { results } = await env.DB.prepare('SELECT type, data FROM library WHERE id = ? ORDER BY part').bind(id).all<{ type: string; data: string }>();
  if (!results.length) throw new HttpError(404, 'not-found');
  const { type } = results[0];
  // With the version in the address it can be kept for good.
  const known = new URL(req.url).searchParams.get('v') === (JSON.parse(user.library) as Library).v;
  return new Response(type.startsWith('image/') ? joinBytes(results.map((r) => unb64(r.data))) : results.map((r) => r.data).join(''), {
    headers: {
      'Content-Type': type.startsWith('image/') ? type : 'application/json; charset=utf-8',
      'Cache-Control': known ? 'private, max-age=31536000, immutable' : 'private, no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Referrer-Policy': 'same-origin',
    },
  });
}
