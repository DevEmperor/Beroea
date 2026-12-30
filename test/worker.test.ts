import { readFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { iconShades, normalizeHex, hexToHsv, hsvToHex, SWATCHES } from '../src/shared/color.ts';
import { BOOKS, CHAPTERS, DAYS, DEFAULT_START as START, MONTHS, planAt, readingSpan } from '../src/shared/plan.ts';
import { packDays, unpackDays } from '../src/shared/types.ts';
import { qr } from '../src/client/lib/qr.ts';
import { accountMail, codeMail } from '../src/worker/email.ts';
import palettes from '../src/worker/icon-palettes.json';
import { recolor } from '../src/worker/icons.ts';
import { cleanJpeg } from '../src/worker/pictures.ts';
import { cleanPrefs, cut, tidy } from '../src/shared/clean.ts';
import { b64url, hashPassword, localTime, randomId, str, unb64url, verifyPassword } from '../src/worker/util.ts';
import { parseWatchwords, unzipXml } from '../src/worker/watchword.ts';
import { allowedEndpoint, encrypt, vapidHeader } from '../src/worker/webpush.ts';

describe('plan', () => {
  it('covers every chapter exactly once in 24 months of 15 readings', () => {
    expect(MONTHS).toHaveLength(24);
    expect(DAYS).toHaveLength(360);
    expect(CHAPTERS).toHaveLength(1189);
    expect(CHAPTERS.every((c) => c.day >= 0)).toBe(true);
    expect(DAYS.reduce((n, d) => n + d.chapters.length, 0)).toBe(1189);
    expect(BOOKS).toHaveLength(66);
    expect(CHAPTERS.at(-1)!.to).toBeCloseTo(1);
  });
  it('knows where a date stands', () => {
    expect(planAt(START, 2026, 12, 31)).toMatchObject({ month: -1, day: null, due: 0 });
    expect(planAt(START, 2027, 1, 1).day).toMatchObject({ id: 0, title: '1. Mose 1–4' });
    expect(planAt(START, 2027, 1, 20)).toMatchObject({ month: 0, day: null, due: 15 });
    expect(planAt(START, 2028, 12, 15).day!.id).toBe(359);
    expect(planAt(START, 2029, 1, 1)).toMatchObject({ day: null, due: 360 });
  });
  it('keeps someone as reading for 15 to 60 minutes', () => {
    expect([1, 10, 17, 50].map(readingSpan)).toEqual([15, 20, 34, 60]);
  });
});

describe('days as bits', () => {
  it('survives the round trip', () => {
    const days = [0, 7, 8, 100, 359];
    expect([...unpackDays(packDays(days))].sort((a, b) => a - b)).toEqual(days);
    expect(unpackDays('').size).toBe(0);
    expect(unpackDays(packDays([-1, 360, 999])).size).toBe(0);
  });
});

describe('profile pictures', () => {
  const face = new Uint8Array(readFileSync(new URL('../scripts/checks/faces/tobias.jpg', import.meta.url)));
  const segment = (marker: number, text: string) => [0xff, marker, 0, text.length + 2, ...new TextEncoder().encode(text)];
  it('lose everything that is not the picture', () => {
    expect(cleanJpeg(face)).toEqual(face);
    expect(cleanJpeg(new Uint8Array([...face.slice(0, 2), ...segment(0xe1, 'Exif GPS'), ...segment(0xfe, 'note'), ...face.slice(2)]))).toEqual(face);
  });
  it('are small square JPEGs or nothing', () => {
    const side = (width: number, height: number) => {
      const b = face.slice();
      const at = b.findIndex((x, i) => x === 0xff && (b[i + 1] === 0xc0 || b[i + 1] === 0xc2));
      b.set([height >> 8, height & 255, width >> 8, width & 255], at + 5);
      return cleanJpeg(b);
    };
    expect(side(512, 512)).not.toBeNull();
    for (const [w, h] of [[513, 513], [65535, 65535], [320, 319], [0, 0]]) expect(side(w, h)).toBeNull();
    // Cut off anywhere before the picture itself, or something else altogether.
    const start = face.findIndex((x, i) => x === 0xff && face[i + 1] === 0xda);
    for (let n = 0; n < start; n += 7) expect(cleanJpeg(face.slice(0, n))).toBeNull();
    expect(cleanJpeg(new TextEncoder().encode('<svg onload="alert(1)">'))).toBeNull();
    expect(cleanJpeg(new Uint8Array(500).fill(0xff))).toBeNull();
  });
});

describe('settings', () => {
  it('drops everything unknown or out of range', () => {
    const p = cleanPrefs({ tool: 'x' as never, bibleserver: '"><script>', youversion: '73', startMonth: 99, hints: ['push', 'push', 'A<b>'], evil: 1 } as never);
    expect(p).toMatchObject({ tool: 'bibleserver', bibleserver: 'LUT', youversion: '73', startMonth: 0, hints: ['push'] });
    expect('evil' in p).toBe(false);
    expect(cleanPrefs({ start: START + 5 }).start).toBe(START + 5);
    for (const start of [1, 2027, 1e9, 24324.5, '24330']) expect(cleanPrefs({ start } as never).start).toBe(START);
  });
});

describe('names and titles', () => {
  it('keep what people write', () => {
    for (const s of ['Zoë', 'Łukasz', 'Hauskreis Mitte', "Rock ’n’ Roll & Co. <3", 'שָׁלוֹם', 'مرحبا', '日本語', '👨‍👩‍👧‍👦 Familie', '👩🏽‍🌾', '❤️‍🔥', '🇩🇪']) expect(tidy(s)).toBe(s);
    expect(tidy('  zwei \n\t Zeilen ')).toBe('zwei Zeilen');
  });
  it('lose what cannot be seen', () => {
    for (const s of ['\u200b\u200b\ufeff\u2060', '\u3164', '\u200d', '\u2066\u2069', '\ud83d', '\u0000', '\u00ad']) expect(tidy(s)).toBe('');
    expect(tidy('\u202eabc\u200d')).toBe('abc');
    expect(tidy('Z' + '\u0351'.repeat(40) + 'a')).toBe('Z' + '\u0351'.repeat(4) + 'a');
  });
  it('are never cut in the middle of a character', () => {
    expect(cut('ab😀', 3)).toBe('ab');
    expect(cut('ab😀', 4)).toBe('ab😀');
  });
});

describe('colours', () => {
  it('are read and calculated', () => {
    expect(normalizeHex(' #ABC ')).toBe('#aabbcc');
    expect(normalizeHex('2060c9')).toBe('#2060c9');
    expect(normalizeHex('blau')).toBeNull();
    for (const [c] of [...SWATCHES, ['#000000'], ['#ffffff'], ['#808080']]) {
      const { h, s, v } = hexToHsv(c);
      expect(hsvToHex(h, s, v)).toBe(c);
    }
  });
  it('give every icon its own colour table, with a valid checksum', () => {
    for (const [file, palette] of Object.entries(palettes)) {
      const png = new Uint8Array(readFileSync(new URL(`../public/${file}`, import.meta.url)));
      expect(recolor(png, palette, '#c4252d'), file).toEqual(png);
      const blue = recolor(png, palette, '#2060c9');
      const length = new DataView(blue.buffer).getUint32(33);
      expect(new DataView(blue.buffer).getUint32(41 + length)).toBe(crc32(blue.subarray(37, 41 + length)));
      const table = Buffer.from(blue.subarray(41, 41 + length)).toString('hex');
      const { top, side } = iconShades('#2060c9');
      const all = new Set(table.match(/.{6}/g));
      expect(all.has(top.slice(1)) && all.has(side.slice(1)), file).toBe(true);
    }
  });
});

describe('util', () => {
  it('hashes and checks passwords', async () => {
    const h = await hashPassword('ein langes Passwort');
    expect(await verifyPassword('ein langes Passwort', h)).toBe(true);
    expect(await verifyPassword('ein anderes Passwort', h)).toBe(false);
    expect(await verifyPassword('x', 'broken')).toBe(false);
  });
  it('cleans texts', () => {
    expect(str('  Ju\u0000lia\u202e ', 'name')).toBe('Julia');
    expect(() => str('   ', 'name')).toThrow();
    expect(randomId(22)).toMatch(/^[A-Za-z0-9]{22}$/);
  });
  it('tells the local time', () => {
    const t = Date.UTC(2027, 5, 30, 22, 5);
    expect(localTime(t, 'Europe/Berlin')).toEqual({ date: '2027-07-01', time: '00:05', y: 2027, m: 7, d: 1 });
    expect(localTime(t, 'Not/AZone').time).toBe('00:05');
  });
});

describe('web push', () => {
  // The example of RFC 8291, appendix A.
  it('encrypts as in the standard', async () => {
    const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
    const raw = unb64url(pub);
    const jwk = { kty: 'EC', crv: 'P-256', x: b64url(raw.slice(1, 33)), y: b64url(raw.slice(33)), d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' };
    const algo = { name: 'ECDH', namedCurve: 'P-256' };
    const { d: _, ...pubJwk } = jwk;
    const keys = { privateKey: await crypto.subtle.importKey('jwk', jwk, algo, true, ['deriveBits']), publicKey: await crypto.subtle.importKey('jwk', pubJwk, algo, true, []) };
    const body = await encrypt(
      { endpoint: '', p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' },
      'When I grow up, I want to be a watermelon',
      { keys, salt: unb64url('DGv6ra1nlYgDCS1FRnbzlw') },
    );
    expect(b64url(body)).toBe(
      'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
    );
  });
  it('signs a token the push service can check', async () => {
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    const pub = b64url(new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer));
    const { d } = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
    const header = await vapidHeader('https://fcm.googleapis.com/fcm/send/abc', pub, d!, 'mailto:a@b.de');
    const [, h, p, s] = /t=([^.]+)\.([^.]+)\.([^,]+), k=/.exec(header)!;
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, unb64url(s), new TextEncoder().encode(`${h}.${p}`))).toBe(true);
    expect(JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/')))).toMatchObject({ aud: 'https://fcm.googleapis.com', sub: 'mailto:a@b.de' });
  });
  it('only calls push services of browsers', () => {
    expect(allowedEndpoint('https://fcm.googleapis.com/fcm/send/x')).toBe(true);
    expect(allowedEndpoint('https://web.push.apple.com/x')).toBe(true);
    expect(allowedEndpoint('https://updates.push.services.mozilla.com/wpush/v2/x')).toBe(true);
    for (const bad of ['http://fcm.googleapis.com/x', 'https://evil.de/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.de/', 'https://fcm.googleapis.com:8443/', 'https://127.0.0.1/', 'https://a@web.push.apple.com/', 'nonsense'])
      expect(allowedEndpoint(bad), bad).toBe(false);
  });
});

describe('e-mails', () => {
  it('shows the code in the subject, in the text and in the page', () => {
    const m = codeMail('048213', 'help@example.com');
    expect(m.subject).toBe('048 213 ist dein Code für Beröa');
    for (const part of [m.text, m.html]) expect(part).toContain('048 213');
    // A code is typed in where it was asked for. A link would only train people to follow links.
    for (const part of [m.text, m.html]) expect(part).not.toMatch(/https?:|href/);
  });
  it('contains the link and nothing that a stranger could have typed', () => {
    for (const kind of ['verify', 'email', 'reset'] as const) {
      const m = accountMail(kind, '<b>Jonas</b>', 'https://beroea.app/x?token=a&b');
      expect(m.text).toContain('https://beroea.app/x?token=a&b');
      expect(m.html).toContain('href="https://beroea.app/x?token=a&amp;b"');
      expect(m.html).not.toContain('<b>');
      expect(m.text.includes('Jonas')).toBe(kind === 'reset');
      expect(m.text + m.html).not.toContain('undefined');
    }
  });
});

describe('QR codes', () => {
  it('draws the one that a scanner has read', async () => {
    const rows = qr('https://beroea.app/invite/Ab3dEf6hIj9k').map((r) => r.map(Number).join(''));
    expect(rows).toHaveLength(29);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rows.join('\n')));
    expect(Buffer.from(hash).toString('hex').slice(0, 16)).toBe('37d6e3ab82570345');
  });
  it('grows with the text and refuses what does not fit', () => {
    expect(qr('x')).toHaveLength(21);
    expect(qr('x'.repeat(106))).toHaveLength(41);
    expect(() => qr('x'.repeat(107))).toThrow();
  });
});

describe('watchwords', () => {
  const xml = `<FreeXml><Losungen><Datum>2027-01-01T00:00:00</Datum><Sonntag /><Losungstext>/Der HERR sprach:/ Sieh &amp; h#ö#re.</Losungstext><Losungsvers>1. Mose 1,1</Losungsvers><Lehrtext>Amen.</Lehrtext><Lehrtextvers>Matthäus 1,1</Lehrtextvers></Losungen></FreeXml>`;
  it('reads the file of the Brüder-Unität', () => {
    expect(parseWatchwords(xml)).toEqual({ '2027-01-01': ['Der HERR sprach: Sieh & höre.', '1. Mose 1,1', 'Amen.', 'Matthäus 1,1'] });
  });
  it('unpacks it', async () => {
    const name = new TextEncoder().encode('Losungen 2027.xml');
    const data = deflateRawSync(new TextEncoder().encode(xml));
    const local = new Uint8Array(30 + name.length + data.length);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    new DataView(local.buffer).setUint16(26, name.length, true);
    const central = new Uint8Array(46 + name.length);
    const c = new DataView(central.buffer);
    c.setUint16(10, 8, true);
    c.setUint32(20, data.length, true);
    c.setUint16(28, name.length, true);
    central.set(name, 46);
    const end = new Uint8Array(22);
    const e = new DataView(end.buffer);
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(10, 1, true);
    e.setUint32(16, local.length, true);
    expect(await unzipXml(new Uint8Array([...local, ...central, ...end]))).toBe(xml);
  });
});
