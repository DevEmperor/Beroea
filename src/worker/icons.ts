import { DEFAULT_COLOR, iconPath, iconShades } from '../shared/color.ts';
import { getUser } from './auth.ts';
import type { Env } from './env.ts';
import palettes from './icon-palettes.json';

/** Our name → the file in public/ it is made from. */
const PICTURES: Record<string, keyof typeof palettes> = {
  '180.png': 'apple-touch-icon.png',
  '192.png': 'icon-192.png',
  '512.png': 'icon-512.png',
  'maskable-512.png': 'icon-maskable-512.png',
};
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

let table: Uint32Array | undefined;
function crc32(data: Uint8Array): number {
  table ??= Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  let c = 0xffffffff;
  for (const b of data) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Fills another colour into the colour table of an icon. The table begins at byte 33 (scripts/build-icons.mjs). */
export function recolor(png: Uint8Array, palette: number[][], color: string): Uint8Array {
  const out = png.slice();
  const view = new DataView(out.buffer);
  const at = 33;
  const length = view.getUint32(at);
  if (String.fromCharCode(...out.subarray(at + 4, at + 8)) !== 'PLTE' || length !== palette.length * 3) throw new Error('Icon and palette do not match');
  const { top, side } = iconShades(color);
  const [a, b] = [rgb(top), rgb(side)];
  palette.forEach((p, i) => {
    for (let k = 0; k < 3; k++) out[at + 8 + i * 3 + k] = Math.max(0, Math.min(255, Math.round(p[k] + (p[3] * a[k] + p[4] * b[k]) / 255)));
  });
  view.setUint32(at + 8 + length, crc32(out.subarray(at + 4, at + 8 + length)));
  return out;
}

/**
 * GET /icon/2060c9/192.png, 180.png, 512.png, maskable-512.png, icon.svg
 * The icon in someone's colour. The colour is part of the address, so browsers may keep the answers, and an
 * installed app notices when the colour changes.
 */
export async function handleIcon(req: Request, env: Env, path: string): Promise<Response> {
  const m = /^\/icon\/([0-9a-f]{6})\/([\w.-]+)$/.exec(path);
  const send = (body: BodyInit | null, type: string, status = 200) =>
    new Response(req.method === 'HEAD' ? null : body, {
      status,
      headers: {
        'Content-Type': type,
        'Cache-Control': status === 200 ? 'public, max-age=604800' : 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  const missing = () => send('Not found', 'text/plain', 404);
  if (!m || (req.method !== 'GET' && req.method !== 'HEAD')) return missing();
  const color = `#${m[1]}`;
  const file = async (name: string) => env.ASSETS.fetch(new URL('/' + name, req.url));

  if (Object.hasOwn(PICTURES, m[2])) {
    const name = PICTURES[m[2]];
    const res = await file(name);
    return res.ok ? send(recolor(new Uint8Array(await res.arrayBuffer()), palettes[name], color), 'image/png') : missing();
  }
  if (m[2] === 'icon.svg') {
    const res = await file('icon.svg');
    const [from, to] = [iconShades(DEFAULT_COLOR), iconShades(color)];
    return res.ok ? send((await res.text()).replaceAll(from.top, to.top).replaceAll(from.side, to.side), 'image/svg+xml') : missing();
  }
  return missing();
}

/**
 * GET /manifest.webmanifest: what the browser reads to install the app, with the icons in the colour of
 * whoever is signed in. Its address is the same for everyone: Chrome may stop updating an installed app when
 * the manifest moves. Chrome looks at it when the app is started and sees by the addresses of the icons that
 * they have changed.
 */
export async function handleManifest(req: Request, env: Env): Promise<Response> {
  const res = await env.ASSETS.fetch(new URL('/manifest.webmanifest', req.url));
  if (!res.ok) return res;
  const color = (await getUser(req, env).catch(() => null))?.color ?? DEFAULT_COLOR;
  const manifest = await res.json<{ icons: { src: string }[] }>();
  const names: Record<string, string> = Object.fromEntries([...Object.entries(PICTURES).map(([ours, theirs]) => [`/${theirs}`, ours]), ['/icon.svg', 'icon.svg']]);
  if (color !== DEFAULT_COLOR) manifest.icons = manifest.icons.map((i) => ({ ...i, src: iconPath(color, names[i.src]) }));
  const headers = new Headers(res.headers);
  for (const h of ['ETag', 'Content-Length', 'Content-Encoding']) headers.delete(h);
  headers.set('Content-Type', 'application/manifest+json');
  headers.set('Cache-Control', 'private, no-store');
  return new Response(req.method === 'HEAD' ? null : JSON.stringify(manifest), { headers });
}
