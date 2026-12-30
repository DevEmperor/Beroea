import type { Env } from './env.ts';
import { b64url, unb64url } from './util.ts';

/** Web Push without a library: message encryption (RFC 8291, aes128gcm) and the sender's signature (VAPID, RFC 8292). */

export interface Subscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

const text = (s: string) => new TextEncoder().encode(s);

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/** The body of a push message, readable only by the browser that made the subscription. */
export async function encrypt(sub: Subscription, message: string, fixed?: { keys: CryptoKeyPair; salt: Uint8Array<ArrayBuffer> }): Promise<Uint8Array<ArrayBuffer>> {
  const theirs = unb64url(sub.p256dh);
  const auth = unb64url(sub.auth);
  const keys = fixed?.keys ?? ((await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const ours = new Uint8Array((await crypto.subtle.exportKey('raw', keys.publicKey)) as ArrayBuffer);
  const theirKey = await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  // Workers types call the parameter $public, the runtime (like every browser) takes `public`.
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey } as unknown as SubtleCryptoDeriveKeyAlgorithm, keys.privateKey, 256));

  const ikm = await hkdf(auth, shared, concat(text('WebPush: info\0'), theirs, ours), 32);
  const key = await hkdf(salt, ikm, text('Content-Encoding: aes128gcm\0') as Uint8Array<ArrayBuffer>, 16);
  const nonce = await hkdf(salt, ikm, text('Content-Encoding: nonce\0') as Uint8Array<ArrayBuffer>, 12);
  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  // One record, closed by the delimiter 2.
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(text(message), new Uint8Array([2]))));
  const recordSize = new Uint8Array([0, 0, 16, 0]);
  return concat(salt, recordSize, new Uint8Array([ours.length]), ours, sealed);
}

/** Header that proves the message comes from this server. */
export async function vapidHeader(endpoint: string, publicKey: string, privateKey: string, subject: string, now = Date.now()): Promise<string> {
  const pub = unb64url(publicKey);
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', d: privateKey, x: b64url(pub.slice(1, 33)), y: b64url(pub.slice(33, 65)), ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const part = (o: unknown) => b64url(text(JSON.stringify(o)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text(unsigned)));
  return `vapid t=${unsigned}.${b64url(sig)}, k=${publicKey}`;
}

/** Only the push services of the browsers. Anything else could make the server call addresses of someone's choice. */
export function allowedEndpoint(endpoint: string): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.port || url.username || endpoint.length > 1000) return false;
  const h = url.hostname;
  return h === 'fcm.googleapis.com' || h === 'android.googleapis.com' || ['.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com'].some((d) => h.endsWith(d));
}

export type PushResult = 'ok' | 'gone' | 'failed';

export async function sendPush(env: Env, sub: Subscription, message: unknown, opts: { ttl: number; topic?: string }): Promise<PushResult> {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !allowedEndpoint(sub.endpoint)) return 'failed';
  try {
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        Authorization: await vapidHeader(sub.endpoint, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY, `mailto:${env.SUPPORT_EMAIL ?? 'contact@devemperor.net'}`),
        'Content-Type': 'application/octet-stream',
        'Content-Encoding': 'aes128gcm',
        TTL: String(Math.max(0, Math.round(opts.ttl))),
        Urgency: 'normal',
        ...(opts.topic ? { Topic: opts.topic } : {}),
      },
      body: await encrypt(sub, JSON.stringify(message)),
    });
    // The person has removed the app or withdrawn the permission.
    if (res.status === 404 || res.status === 410) return 'gone';
    if (!res.ok) {
      console.warn('Push refused', res.status, new URL(sub.endpoint).hostname, (await res.text()).slice(0, 200));
      return 'failed';
    }
    return 'ok';
  } catch (e) {
    console.warn('Push failed', e);
    return 'failed';
  }
}
