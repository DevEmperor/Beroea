// A code by e-mail, from asking for it to using it.
import { api, ApiError } from './api.ts';
import { CODE, keep, kept } from './keep.ts';
import { object } from './sound.ts';

const MINUTES = 15;
const PAUSE_MS = 30_000;
/** What was typed before the code was asked for. */
export interface Asked {
  email: string;
  mode: 'login' | 'register';
  name: string;
}
export type Proof = { ticket: string; code: string };

/** One request for a code. The page may be thrown away while someone looks into their e-mails, so it can be kept. */
export class CodeRequest {
  /** The last two: the first e-mail often arrives after a second one was asked for. */
  tickets = $state<string[]>([]);
  private sentAt = 0;

  constructor(
    public email: string,
    private asked: Asked | null = null,
  ) {}

  /** False: the last one has only just gone out. */
  async send(): Promise<boolean> {
    if (Date.now() - this.sentAt < PAUSE_MS) return false;
    const { ticket } = await api<{ ticket: string }>('auth/code', { body: { email: this.email } });
    if (typeof ticket !== 'string') throw new ApiError(0, 'error', 'Not a ticket');
    this.tickets = [ticket, ...this.tickets].slice(0, 2);
    this.sentAt = Date.now();
    this.store();
    return true;
  }

  /** Tries the code with the newest e-mail first, then with the one before. */
  async use<T>(code: string, run: (proof: Proof) => Promise<T>): Promise<T> {
    let first: unknown;
    for (const ticket of this.tickets) {
      try {
        const r = await run({ ticket, code });
        this.done();
        return r;
      } catch (e) {
        if (!(e instanceof ApiError) || !['wrong-code', 'code-expired', 'code-used-up'].includes(e.code)) throw e;
        first ??= e;
      }
    }
    throw first ?? new ApiError(400, 'code-expired', 'No code');
  }

  done() {
    if (this.asked) keep(CODE, null);
  }
  private store() {
    if (this.asked) keep(CODE, { ...this.asked, tickets: $state.snapshot(this.tickets), at: this.sentAt });
  }

  /** The request that was under way here when the page was closed. */
  static waiting(mode: Asked['mode']): { request: CodeRequest; name: string } | null {
    const v = kept(CODE);
    if (!object(v)) return null;
    const age = Date.now() - Number(v.at);
    if (!(age >= 0 && age < MINUTES * 60_000) || typeof v.email !== 'string' || !Array.isArray(v.tickets) || !v.tickets.length || !v.tickets.every((t) => typeof t === 'string')) {
      keep(CODE, null);
      return null;
    }
    if (v.mode !== mode) return null;
    const name = typeof v.name === 'string' ? v.name : '';
    const request = new CodeRequest(v.email, { email: v.email, mode, name });
    request.tickets = v.tickets.slice(0, 2);
    request.sentAt = Number(v.at);
    return { request, name };
  }
}
