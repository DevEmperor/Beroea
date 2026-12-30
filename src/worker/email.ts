import { LIMITS } from '../shared/types.ts';
import type { Env } from './env.ts';

interface Mail {
  subject: string;
  text: string;
  html: string;
}
export type MailKind = 'verify' | 'reset' | 'email';

/** "Beröa <noreply@beroea.app>" → { name, email } */
function parseFrom(from: string): string | { email: string; name: string } {
  const m = /^\s*(.+?)\s*<([^>]+)>\s*$/.exec(from);
  return m ? { name: m[1], email: m[2] } : from;
}

/**
 * Account e-mails only (codes, address confirmation, password reset). A hard monthly cap keeps sending inside
 * the free allowance. Above it nothing is sent until the month changes. The last part of it is only for
 * codes and forgotten passwords, so nobody is locked out because many addresses were confirmed.
 */
export async function sendMail(env: Env, to: string, mail: Mail, kind: MailKind | 'code'): Promise<boolean> {
  const month = new Date().toISOString().slice(0, 7);
  const row = await env.DB.prepare('INSERT INTO email_quota (month, count) VALUES (?, 1) ON CONFLICT(month) DO UPDATE SET count = count + 1 RETURNING count')
    .bind(month)
    .first<{ count: number }>();
  if ((row?.count ?? 0) > LIMITS.emailsPerMonth - (kind === 'reset' || kind === 'code' ? 0 : LIMITS.emailsKeptForPasswords)) {
    console.warn(`E-mail quota for ${month} reached, not sending "${mail.subject}"`);
    return false;
  }
  if (!env.EMAIL || !env.EMAIL_FROM) {
    // No sender configured (development): print instead of sending.
    console.log(`[mail] to=${to} subject="${mail.subject}"\n${mail.text}`);
    return true;
  }
  try {
    const sent = await env.EMAIL.send({
      to,
      from: parseFrom(env.EMAIL_FROM),
      // The sender's address takes no e-mails. An answer goes to somebody who reads it.
      ...(env.SUPPORT_EMAIL ? { replyTo: { email: env.SUPPORT_EMAIL, name: 'Beröa' } } : {}),
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      // Only headers that Cloudflare allows, it refuses the whole e-mail otherwise.
      headers: { 'Auto-Submitted': 'auto-generated', 'Content-Language': 'de' },
    });
    // The number under which Cloudflare lists it (Email Service, Activity log), without the address.
    console.log(`E-mail handed over (${kind})`, sent?.messageId ?? '');
    return true;
  } catch (e) {
    console.error('E-mail failed', e);
    return false;
  }
}

const COPY: Record<MailKind, { subject: string; intro: string; button: string; outro: string }> = {
  verify: {
    subject: 'Bitte bestätige deine E-Mail-Adresse',
    intro: 'schön, dass du mitliest. Bitte bestätige deine E-Mail-Adresse. Sie wird gebraucht, falls du dein Passwort einmal vergisst.',
    button: 'E-Mail-Adresse bestätigen',
    outro: 'Der Link gilt 7 Tage. Wenn du kein Konto angelegt hast, kannst du diese Nachricht ignorieren.',
  },
  email: {
    subject: 'Neue E-Mail-Adresse bestätigen',
    intro: 'du möchtest dich bei Beröa mit dieser Adresse anmelden. Bitte bestätige sie. Bis dahin bleibt deine bisherige Adresse gültig.',
    button: 'Neue Adresse bestätigen',
    outro: 'Der Link gilt 48 Stunden. Wenn du das nicht warst, ignoriere diese Nachricht.',
  },
  reset: {
    subject: 'Neues Passwort festlegen',
    intro: 'über diesen Link legst du ein neues Passwort für Beröa fest.',
    button: 'Neues Passwort festlegen',
    outro: 'Der Link gilt eine Stunde. Wenn du das nicht angefordert hast, ignoriere diese Nachricht. Dein Passwort bleibt dann, wie es ist.',
  },
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function accountMail(kind: MailKind, name: string, link: string, support?: string): Mail {
  const c = COPY[kind];
  const help = support ? `Fragen? Schreib an ${support}.` : '';
  // Anyone can enter any address when signing up. A name of their choice would put their words into our
  // e-mail, so only someone who already has an account is addressed by name.
  const hello = kind === 'reset' ? `Hallo ${name},` : 'Hallo,';
  const text = `${hello}\n\n${c.intro}\n\n${link}\n\n${c.outro}${help ? `\n${help}` : ''}\n\n${FOOT}`;
  const html = page(c.subject, c.intro, `<tr><td style="padding:8px 32px;font-size:16px;line-height:1.55">${esc(hello)}<br><br>${esc(c.intro)}</td></tr>
<tr><td style="padding:16px 32px 8px"><a href="${esc(link)}" style="display:inline-block;background:#c4252d;color:#ffffff;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:12px">${esc(c.button)}</a></td></tr>
<tr><td style="padding:8px 32px 28px;font-size:14px;line-height:1.5;color:#59606a">${esc(c.outro)}${help ? `<br>${esc(help)}` : ''}<br><br><span style="word-break:break-all">${esc(link)}</span></td></tr>`);
  return { subject: `Beröa: ${c.subject}`, text, html };
}

/** The code stands in the subject, so it can be read off the notification without opening the e-mail. */
export function codeMail(code: string, support?: string): Mail {
  const shown = `${code.slice(0, 3)} ${code.slice(3)}`;
  const intro = 'dein Code für die Anmeldung bei Beröa ist:';
  const outro = `Er gilt 15 Minuten. Gib ihn nur auf beroea.app ein und nenne ihn niemandem. Wenn du dich gerade nicht anmelden möchtest, kannst du diese Nachricht ignorieren.${support ? ` Fragen? Schreib an ${support}.` : ''}`;
  return {
    subject: `${shown} ist dein Code für Beröa`,
    text: `Hallo,\n\n${intro}\n\n${shown}\n\n${outro}\n\n${FOOT}`,
    html: page('Dein Code für Beröa', 'Er gilt 15 Minuten.', `<tr><td style="padding:8px 32px;font-size:16px;line-height:1.55">Hallo,<br><br>${intro}</td></tr>
<tr><td style="padding:14px 32px 10px;font-size:34px;font-weight:700;letter-spacing:3px;white-space:nowrap">${shown}</td></tr>
<tr><td style="padding:8px 32px 28px;font-size:14px;line-height:1.5;color:#59606a">${esc(outro)}</td></tr>`),
  };
}

/** Whoever gets an e-mail without having asked for it can read here where it comes from. */
const FOOT = 'Beröa ist ein Leseplan für die Bibel in zwei Jahren. Du bekommst diese Nachricht, weil deine Adresse auf beroea.app eingegeben wurde. Einen Newsletter gibt es nicht.';

/** The first words are what a list of e-mails shows after the subject. They are not visible in the e-mail. */
const page = (title: string, first: string, rows: string) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head><body style="margin:0;padding:24px;background:#eff0f2;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16181c">
<div style="display:none;max-height:0;overflow:hidden">${esc(first)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:16px" cellpadding="0" cellspacing="0">
<tr><td style="padding:28px 32px 4px;font-size:22px;font-weight:700">Beröa</td></tr>
${rows}
</table>
<p style="max-width:456px;margin:18px auto 0;font-size:13px;line-height:1.5;color:#59606a;text-align:left">${FOOT}</p>
</td></tr></table></body></html>`;
