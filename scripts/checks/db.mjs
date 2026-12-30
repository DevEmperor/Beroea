// The database of the development server, for what cannot be seen from outside.
import { hash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const folder = new URL('../../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/', import.meta.url);
const file = existsSync(folder) && readdirSync(folder).find((f) => /^[0-9a-f]{20,}\.sqlite$/.test(f));
export const db = file ? new DatabaseSync(new URL(file, folder).pathname, { timeout: 3000 }) : null;

/**
 * The six digits that went out for a ticket. Only their hash is stored, so all of them are tried: about a
 * second here, and impossible for anyone who does not have both the ticket and the database.
 */
export function codeFor(ticket) {
  const wanted = db?.prepare('SELECT code_hash FROM codes WHERE ticket_hash = ?').get(hash('sha256', ticket))?.code_hash;
  if (!wanted) throw new Error('No code for this ticket');
  for (let n = 0; n < 1_000_000; n++) {
    const code = String(n).padStart(6, '0');
    if (hash('sha256', `${ticket}:${code}`) === wanted) return code;
  }
  throw new Error('The stored code is not one of six digits');
}
/** The code that the page in this browser is waiting for. */
export const codeOf = async (page) => codeFor(await page.evaluate(`JSON.parse(localStorage.getItem('beroea.code')).tickets[0]`));
