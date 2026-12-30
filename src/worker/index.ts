import { handleAdmin } from './admin.ts';
import { getUser, handleAuth, sessionHash } from './auth.ts';
import { channel } from './channel.ts';
import type { Env } from './env.ts';
import { handleGroups, handleInvites } from './groups.ts';
import { handleIcon, handleManifest } from './icons.ts';
import { handleLibrary } from './library.ts';
import { clientIp, rateLimit } from './limits.ts';
import { handleMyPicture, handlePictures } from './pictures.ts';
import { handlePush, remind } from './push.ts';
import { handleMe, handleReading, handleSync, loadState } from './state.ts';
import { HttpError, errorResponse, isLocal, json } from './util.ts';
import { handleWatchwords } from './watchword.ts';

export { Channel } from './channel.ts';

async function api(req: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  const [area, ...rest] = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);

  // Requests that change something must come from our own pages (CSRF protection).
  const origin = req.headers.get('Origin');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (req.headers.get('X-Beroea') !== '1') throw new HttpError(403, 'csrf');
    if (origin && origin !== url.origin) throw new HttpError(403, 'bad-origin');
  }
  if (area === 'health') return json({ ok: true, version: __APP_VERSION__ });
  // Pictures count on their own: a large group shows many at once.
  await rateLimit(env.API_LIMIT, `${area === 'pictures' || area === 'library' ? area : 'api'}:${clientIp(req)}`);

  switch (area) {
    case 'auth':
      return handleAuth(req, env, ctx, rest.join('/'));
    case 'state': {
      // The page asks this at every start, so "nobody is signed in" is an ordinary answer and no error.
      const user = await getUser(req, env);
      return json(user ? await loadState(env, user) : { me: null });
    }
    case 'sync':
      if (req.method !== 'POST') throw new HttpError(405, 'method');
      return handleSync(req, env, ctx);
    case 'reading':
      return handleReading(req, env, ctx);
    case 'me':
      return rest[0] === 'picture' ? handleMyPicture(req, env, ctx) : handleMe(req, env, ctx);
    case 'pictures':
      return handlePictures(req, env, rest[0]);
    case 'groups':
      return handleGroups(req, env, ctx, rest);
    case 'invites':
      return handleInvites(req, env, rest);
    case 'push':
      return handlePush(req, env, rest);
    case 'watchwords':
      return handleWatchwords(env, rest[0]);
    case 'library':
      return handleLibrary(req, env, rest.join('/'));
    case 'admin':
      return handleAdmin(req, env, ctx, rest);
    case 'live': {
      if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') throw new HttpError(426, 'websocket');
      // Browsers do not apply the same-origin policy to WebSockets, so it is checked here.
      if (origin !== url.origin) throw new HttpError(403, 'bad-origin');
      const user = await getUser(req, env);
      if (!user) throw new HttpError(401, 'unauthorized');
      const headers = new Headers({ Upgrade: 'websocket', 'X-Session': (await sessionHash(req)) ?? '-' });
      return channel(env, user.id).fetch('https://channel/', { headers });
    }
    default:
      throw new HttpError(404, 'not-found');
  }
}

export default {
  async fetch(req, env, ctx): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      if (url.protocol === 'http:' && !isLocal(url)) return errorResponse(new HttpError(403, 'https-only'));
      try {
        return await api(req, env, ctx, url);
      } catch (e) {
        return errorResponse(e);
      }
    }
    if (url.pathname.startsWith('/icon/')) return handleIcon(req, env, url.pathname);
    if (url.pathname === '/manifest.webmanifest') return handleManifest(req, env);
    const res = await env.ASSETS.fetch(req);
    // A file of another version is missing for a moment around an update. The page that stands in for unknown
    // addresses must not be kept under its name, because browsers keep files in /assets/ for a year.
    if (url.pathname.startsWith('/assets/') && res.headers.get('Content-Type')?.startsWith('text/html')) {
      return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } });
    }
    return res;
  },
  async scheduled(_event, env, ctx): Promise<void> {
    ctx.waitUntil(remind(env).then((n) => n && console.log(`Reminded ${n}`)));
  },
} satisfies ExportedHandler<Env>;
