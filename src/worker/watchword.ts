import type { Env } from './env.ts';
import { HttpError, json } from './util.ts';

/**
 * "Die Losungen" of the Herrnhuter Brüdergemeine, from the file they offer for websites. Their terms
 * (losungen.de/digital/nutzungsbedingungen) allow both verses, unchanged, for this year and the one
 * before and after it, with their copyright line next to it. The texts are not part of this repository:
 * the server fetches a year once and keeps it.
 */
export type Watchword = [text: string, ref: string, text2: string, ref2: string];

const RETRY_MS = 12 * 3600 * 1000;

const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** The file marks introductions as /…:/ and stressed words as #…#. Both are only typography. */
const plain = (s: string) => unescape(s).replace(/\/([^/]*:)\//g, '$1').replace(/#/g, '').replace(/\s+/g, ' ').trim();

export function parseWatchwords(xml: string): Record<string, Watchword> {
  const out: Record<string, Watchword> = {};
  const tag = (block: string, name: string) => plain(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(block)?.[1] ?? '');
  for (const [, block] of xml.matchAll(/<Losungen>([\s\S]*?)<\/Losungen>/g)) {
    const date = tag(block, 'Datum').slice(0, 10);
    const w: Watchword = [tag(block, 'Losungstext'), tag(block, 'Losungsvers'), tag(block, 'Lehrtext'), tag(block, 'Lehrtextvers')];
    if (/^\d{4}-\d\d-\d\d$/.test(date) && w.every(Boolean)) out[date] = w;
  }
  return out;
}

/** The first XML file in a ZIP archive. */
export async function unzipXml(zip: Uint8Array): Promise<string> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let end = zip.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Not a ZIP file');
  let p = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 20, true);
    const nameLength = view.getUint16(p + 28, true);
    const name = new TextDecoder().decode(zip.subarray(p + 46, p + 46 + nameLength));
    const local = view.getUint32(p + 42, true);
    if (/\.xml$/i.test(name)) {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = zip.slice(start, start + size);
      if (method === 0) return new TextDecoder().decode(data);
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(stream).text();
    }
    p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
  }
  throw new Error('No XML file in the archive');
}

async function year(env: Env, y: number): Promise<Record<string, Watchword>> {
  const row = await env.DB.prepare('SELECT data, fetched_at FROM watchwords WHERE year = ?').bind(y).first<{ data: string; fetched_at: number }>();
  if (row && (row.data !== '{}' || Date.now() - row.fetched_at < RETRY_MS)) return JSON.parse(row.data);
  let data: Record<string, Watchword> = {};
  try {
    const res = await fetch(`https://www.losungen.de/fileadmin/media-losungen/download/Losung_${y}_XML.zip`);
    if (res.ok) data = parseWatchwords(await unzipXml(new Uint8Array(await res.arrayBuffer())));
    else console.warn(`Losungen ${y}: ${res.status}`);
  } catch (e) {
    console.warn(`Losungen ${y} not loaded`, e);
  }
  // An empty year is kept too, so a missing file is not asked for with every visit.
  await env.DB.prepare('INSERT INTO watchwords (year, data, fetched_at) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET data = excluded.data, fetched_at = excluded.fetched_at')
    .bind(y, JSON.stringify(data), Date.now())
    .run();
  return data;
}

/** GET /api/watchwords/2027-01 → the days of one month. */
export async function handleWatchwords(env: Env, month: string | undefined): Promise<Response> {
  const m = /^(20\d\d)-(0[1-9]|1[0-2])$/.exec(month ?? '');
  const y = Number(m?.[1]);
  if (!m) throw new HttpError(404, 'not-found');
  // Their terms allow this year and the one before and after it. Beyond that there simply are none.
  if (Math.abs(y - new Date().getUTCFullYear()) > 1) return json({ days: {} });
  const all = await year(env, y);
  const days = Object.fromEntries(Object.entries(all).filter(([d]) => d.startsWith(m[0])));
  return json({ days }, { headers: { 'Cache-Control': Object.keys(days).length ? 'public, max-age=86400' : 'no-store' } });
}
