import { DAYS, planAt, readingSpan, WPM, type DayInfo, type PlanDay } from '../../shared/plan.ts';
import { DEFAULT_PREFS, packDays, unpackDays, type Group, type LiveMessage, type Me, type Member, type OwnBook, type Prefs, type QuizResult, type Reading, type State, type SyncRequest, type Tick } from '../../shared/types.ts';
import { api, ApiError } from './api.ts';
import { clock, setServerTime, stamp, today } from './clock.svelte.ts';
import { cleanPrefs } from '../../shared/clean.ts';
import { DEFAULT_COLOR } from '../../shared/color.ts';
import { setAccent } from './device.svelte.ts';
import { calmDown, celebrate } from './feast.svelte.ts';
import { keep, kept, LIBRARY, OUTBOX, STATE } from './keep.ts';
import { guestStart, planStart, setPlanStart } from './schedule.svelte.ts';
import { emptyOutbox, isMe, object, soundOutbox, soundState, type Outbox } from './sound.ts';
import { serverVersion } from './update.svelte.ts';

/**
 * Everything the app knows. The page works on its own copy: a tick counts at once, is kept on the device
 * and goes to the server when there is a connection. The server merges (the later change wins) and tells
 * the other devices and the group over the live connection.
 */

/** An answer that is none: the sign-in page of a public network, or half of one. Asking again may help. */
const nonsense = () => new ApiError(0, 'error', 'Not an answer from Beröa');

class Store {
  phase = $state<'loading' | 'guest' | 'ready'>('loading');
  /** Something is waiting to be sent. */
  pending = $state(false);
  online = $state(navigator.onLine);
  /** The live connection to the server stands. */
  live = $state(false);

  me = $state.raw<Me | null>(null);
  prefs = $state.raw<Prefs>(DEFAULT_PREFS);
  ticks = $state.raw<Map<number, Tick>>(new Map());
  own = $state.raw<OwnBook[]>([]);
  quiz = $state.raw<Map<number, QuizResult>>(new Map());
  groups = $state.raw<Group[]>([]);
  vapid = $state('');
  private running = $state.raw<Reading | null>(null);
  private prefsAt = 0;
  private outbox: Outbox = emptyOutbox();
  /** Whose changes were waiting when the page was opened. */
  private outboxOf: string | null = null;

  /** Read plan days. */
  done = $derived(new Set([...this.ticks.values()].filter((t) => t[1] === 1).map((t) => t[0])));
  /** What this person is reading right now. It ends on its own when its time is over. */
  reading = $derived(this.running && this.running.until > clock.real ? this.running : null);
  /** The book for the free time. */
  book = $derived(this.own.find((b) => b.active && !b.deleted) ?? null);
  /** Everyone from all groups once, without this person. */
  mates = $derived.by(() => {
    const seen = new Map<string, Member>();
    for (const g of this.groups) for (const m of g.members) if (m.id !== this.me?.id && !seen.has(m.id)) seen.set(m.id, m);
    return [...seen.values()];
  });
  /** Read days of the others, by person. */
  matesDone = $derived(new Map(this.mates.map((m) => [m.id, unpackDays(m.bits)])));

  constructor() {
    const cached = soundState(kept(STATE));
    const waiting = kept(OUTBOX);
    const from = object(waiting) && typeof waiting.user === 'string' ? waiting.user : null;
    // Without a state it is not known yet who will be signed in: then only with the name of the person on it.
    if (cached ? !from || from === cached.me.id : from) {
      this.outbox = soundOutbox(waiting);
      this.outboxOf = from;
      this.pending = this.hasOutbox();
    }
    if (cached) {
      this.apply(cached, true);
      this.phase = 'ready';
    }
    addEventListener('online', () => {
      this.online = true;
      this.retryMs = 1000;
      void this.flush().then(() => this.refresh());
      this.connect();
    });
    addEventListener('offline', () => (this.online = false));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || this.phase !== 'ready') return;
      // Phones cut the connection of a page in the background without telling it.
      this.connect();
      if (Date.now() - this.fetchedAt > 30_000) void this.refresh();
      void this.flush();
    });
    // The same account in a second tab of this browser.
    addEventListener('storage', (e) => {
      if (e.key === STATE && e.newValue === null && this.phase === 'ready') this.forget();
    });
  }

  // ---- State from the server ------------------------------------------------------------------------

  private fetchedAt = 0;
  private refreshing: Promise<void> | null = null;
  /** How long until it asks again who is signed in, when there was no answer. */
  private askMs = 3000;
  /** Counts what came in over the live connection. */
  private heard = 0;

  /** An answer that was under way while something came in may be older than that: then ask once more. */
  private overtaken(heard: number) {
    if (this.heard !== heard) this.refreshSoon();
  }

  refresh(): Promise<void> {
    this.refreshing ??= (async () => {
      const heard = this.heard;
      try {
        const r = await api<State | { me: null }>('state');
        const s = soundState(r, true);
        if (s) {
          this.take(s);
          this.overtaken(heard);
          // What an earlier visit could not send any more.
          if (this.hasOutbox() && !this.flushing) this.queue(0);
        } else if (r.me === null) this.forget();
        else throw nonsense();
        this.askMs = 3000;
      } catch {
        if (this.phase === 'loading') this.phase = 'guest';
        // Nobody knows yet whether someone is signed in here, so the question stays open.
        if (this.phase === 'guest' && navigator.onLine) {
          clearTimeout(this.syncTimer);
          this.syncTimer = setTimeout(() => void this.refresh(), this.askMs);
          this.askMs = Math.min(60_000, this.askMs * 2);
        }
      } finally {
        this.refreshing = null;
      }
    })();
    return this.refreshing;
  }

  private take(s: State) {
    this.fetchedAt = Date.now();
    // Someone else has signed in on this browser: what was waiting belongs to the person before.
    const before = this.me?.id ?? this.outboxOf;
    if (before && before !== s.me.id) {
      this.outbox = emptyOutbox();
      this.pending = false;
      keep(OUTBOX, null);
    }
    this.outboxOf = null;
    this.apply(s);
    keep(STATE, s);
    this.phase = 'ready';
    this.connect();
  }

  private apply(s: State, cached = false) {
    if (!cached) {
      setServerTime(s.now);
      serverVersion(s.version);
    }
    this.me = s.me;
    this.vapid = s.vapid;
    this.groups = s.groups;
    this.running = s.reading;
    const ticks = new Map(s.ticks.map((t) => [t[0], t]));
    // What has not arrived there yet still counts here.
    for (const t of this.outbox.ticks) if (t[2] > (ticks.get(t[0])?.[2] ?? 0)) ticks.set(t[0], t);
    this.ticks = ticks;
    const own = new Map(s.own.map((o) => [o.id, o]));
    for (const o of this.outbox.own) if (o.at >= (own.get(o.id)?.at ?? 0)) own.set(o.id, o);
    this.own = [...own.values()].sort((a, b) => b.created - a.created);
    this.quiz = new Map([...this.outbox.quiz, ...s.quiz].map((q) => [q[0], q]));
    this.prefsAt = s.prefsAt;
    this.prefs = cleanPrefs({ ...s.prefs, ...this.outbox.prefs?.value });
    setPlanStart(this.prefs.start);
    setAccent(s.me.color);
  }

  /** Keeps the current state on the device, so the next start shows it without a connection. */
  private remember() {
    if (!this.me) return;
    const s: State = {
      me: this.me,
      prefs: this.prefs,
      prefsAt: this.prefsAt,
      ticks: [...this.ticks.values()],
      own: this.own,
      quiz: [...this.quiz.values()],
      reading: this.running,
      groups: this.groups,
      now: stamp(),
      version: '',
      vapid: this.vapid,
    };
    keep(STATE, s);
  }
  private keepOutbox() {
    keep(OUTBOX, this.hasOutbox() ? { ...this.outbox, user: this.me?.id } : null);
  }

  /** Signed out here, elsewhere, or the account is gone. */
  forget() {
    keep(STATE, null);
    keep(OUTBOX, null);
    keep(LIBRARY, null);
    this.outbox = emptyOutbox();
    this.outboxOf = null;
    this.pending = false;
    this.disconnect();
    this.me = null;
    this.ticks = new Map();
    this.own = [];
    this.quiz = new Map();
    this.groups = [];
    this.running = null;
    this.prefs = DEFAULT_PREFS;
    setPlanStart(guestStart());
    this.phase = 'guest';
    setAccent(DEFAULT_COLOR);
    void navigator.clearAppBadge?.().catch(() => {});
  }

  // ---- Changes --------------------------------------------------------------------------------------

  private hasOutbox = () => !!(this.outbox.ticks.length || this.outbox.own.length || this.outbox.quiz.length || this.outbox.prefs);
  private flushing: Promise<void> | null = null;
  private flushTimer: ReturnType<typeof setTimeout> | undefined;
  private retryMs = 1000;

  private queue(delay = 250) {
    this.pending = true;
    this.keepOutbox();
    this.remember();
    clearTimeout(this.flushTimer);
    this.flushTimer = setTimeout(() => void this.flush(), delay);
  }

  /** Sends what is waiting. Repeating it does no harm, so after a failure it simply runs again. */
  flush(): Promise<void> {
    if (!this.hasOutbox() || !this.me) return Promise.resolve();
    this.flushing ??= (async () => {
      const sent = this.outbox;
      const body: SyncRequest = { ticks: sent.ticks, own: sent.own, quiz: sent.quiz, ...(sent.prefs ? { prefs: sent.prefs } : {}) };
      // New changes while this is under way go into a new box.
      const mine = { ticks: [...sent.ticks], own: [...sent.own], quiz: [...sent.quiz], prefs: sent.prefs };
      const heard = this.heard;
      try {
        const s = soundState(await api('sync', { body }), true);
        // Only a real answer means that it has arrived.
        if (!s) throw nonsense();
        this.outbox = {
          ticks: this.outbox.ticks.filter((t) => !mine.ticks.includes(t)),
          own: this.outbox.own.filter((o) => !mine.own.includes(o)),
          quiz: this.outbox.quiz.filter((q) => !mine.quiz.includes(q)),
          prefs: this.outbox.prefs === mine.prefs ? null : this.outbox.prefs,
        };
        this.keepOutbox();
        this.pending = this.hasOutbox();
        this.retryMs = 1000;
        this.take(s);
        this.overtaken(heard);
      } catch (e) {
        // Only what the server itself has said counts, not what something on the way there answers.
        const said = e instanceof ApiError && e.code !== 'error' ? e.status : 0;
        if (said === 401) return this.forget();
        if (said === 400 || said === 413) {
          // Refused for good: asking again would never end.
          console.warn('Changes refused', e);
          this.outbox = emptyOutbox();
          this.keepOutbox();
          this.pending = false;
          return;
        }
        clearTimeout(this.flushTimer);
        this.flushTimer = setTimeout(() => void this.flush(), this.retryMs);
        this.retryMs = Math.min(60_000, this.retryMs * 2);
      }
    })().finally(() => {
      this.flushing = null;
      if (this.pending && this.retryMs === 1000) this.queue(0);
    });
    return this.flushing;
  }

  /** Marks a plan day as read or takes the mark back. */
  tick(day: number, done: boolean) {
    if (done) celebrate(day, this.done);
    else calmDown(day);
    const t: Tick = [day, done ? 1 : 0, stamp(), today().key];
    this.ticks = new Map(this.ticks).set(day, t);
    this.outbox.ticks = [...this.outbox.ticks.filter((x) => x[0] !== day), t];
    if (done && this.running?.day === day) this.running = null;
    if (this.me) this.showSelf({ bits: packDays(this.done), last: done ? t[2] : undefined });
    this.queue();
  }

  /** This person's own row in the groups, before the server answers. */
  private showSelf(change: { bits?: string; last?: number; reading?: Reading | null }) {
    const id = this.me!.id;
    this.updateMember(id, (m) => ({ ...m, ...(change.bits !== undefined ? { bits: change.bits } : {}), ...(change.last ? { last: change.last, lastOn: today().key } : {}), ...(change.reading !== undefined ? { reading: change.reading } : {}) }));
  }
  private updateMember(id: string, change: (m: Member) => Member) {
    this.groups = this.groups.map((g) => (g.members.some((m) => m.id === id) ? { ...g, members: g.members.map((m) => (m.id === id ? change(m) : m)) } : g));
  }

  /** `step`: the first step that is answered with it, see Steps.svelte. */
  setPrefs(value: Partial<Prefs>, step?: string) {
    if (step) value = { ...value, hints: [...new Set([...this.prefs.hints, step])] };
    this.prefs = { ...this.prefs, ...value };
    this.outbox.prefs = { value: { ...this.outbox.prefs?.value, ...value }, at: stamp() };
    if (value.start !== undefined || value.startMonth !== undefined) {
      setPlanStart(this.prefs.start);
      if (this.me) this.updateMember(this.me.id, (m) => ({ ...m, start: this.prefs.start, startMonth: this.prefs.startMonth }));
    }
    this.queue(500);
  }
  /** A step or a hint is done, although no setting has changed. */
  note(step: string) {
    if (!this.prefs.hints.includes(step)) this.setPrefs({}, step);
  }
  /**
   * Lets the plan begin in another month. What has been read stays read. `fresh`: earlier months do not count
   * as open, for joining a plan that is under way.
   */
  setStart(start: number, fresh = false) {
    const t = today();
    const month = planAt(start, t.year, t.m, t.d).month;
    this.setPrefs({ start, startMonth: fresh ? Math.min(23, Math.max(0, month)) : 0, seenMonth: -1 }, 'start');
  }

  saveQuiz(day: number, score: number, total: number) {
    if (this.quiz.has(day)) return;
    const q: QuizResult = [day, score, total, stamp()];
    this.quiz = new Map(this.quiz).set(day, q);
    this.outbox.quiz = [...this.outbox.quiz, q];
    this.queue();
  }

  saveBook(book: Partial<OwnBook> & { title: string; total: number }): OwnBook {
    const at = stamp();
    const full: OwnBook = { id: crypto.randomUUID(), book: null, read: 0, active: 1, deleted: 0, created: at, finished: null, ...book, at };
    const changed = [full];
    // Only one book at a time is the current one.
    if (full.active) for (const o of this.own) if (o.active && o.id !== full.id) changed.push({ ...o, active: 0, at });
    const ids = new Set(changed.map((o) => o.id));
    this.own = [...changed, ...this.own.filter((o) => !ids.has(o.id))].sort((a, b) => b.created - a.created);
    this.outbox.own = [...changed, ...this.outbox.own.filter((o) => !ids.has(o.id))];
    if (this.running?.day === null) this.running = null;
    this.queue();
    return full;
  }

  /** Counts one chapter of the current book as read (or one back). */
  stepBook(book: OwnBook, by: 1 | -1) {
    const read = Math.min(book.total, Math.max(0, book.read + by));
    this.saveBook({ ...book, read, finished: read === book.total ? stamp() : null });
  }

  /** Quietly changes who I am: name, colour, visibility, notifications. */
  async setMe(change: Partial<Pick<Me, 'name' | 'color' | 'share' | 'quiet'>> & { notify?: Partial<Me['notify']> }) {
    const before = this.me!;
    this.me = { ...before, ...change, notify: { ...before.notify, ...change.notify } };
    if (change.color) setAccent(change.color);
    try {
      const { me } = await api<{ me: Me }>('me', { method: 'PATCH', body: change });
      if (!isMe(me)) throw nonsense();
      this.me = me;
      this.updateMember(me.id, (m) => ({ ...m, name: me.name, color: me.color, share: me.share }));
      this.remember();
    } catch (e) {
      // Signed out in the meantime: then there is nobody to give it back to.
      if (this.me) {
        this.me = before;
        setAccent(before.color);
      }
      throw e;
    }
  }
  /** A new profile picture, or none any more. */
  async setPicture(picture: Blob | null) {
    const { me } = await api<{ me: Me }>('me/picture', picture ? { method: 'PUT', body: picture } : { method: 'DELETE' });
    if (!isMe(me)) throw nonsense();
    this.me = me;
    this.updateMember(me.id, (m) => ({ ...m, picture: me.picture }));
    this.remember();
  }

  // ---- Reading now ----------------------------------------------------------------------------------

  start(what: { day: PlanDay } | { label: string; minutes: number }) {
    const day = 'day' in what ? what.day : null;
    const minutes = day ? Math.max(1, Math.round(day.words / WPM)) : (what as { minutes: number }).minutes;
    const label = day ? day.title : (what as { label: string }).label;
    const from = stamp();
    const reading: Reading = { day: day?.id ?? null, label, minutes, from, until: from + readingSpan(minutes) * 60_000 };
    this.running = reading;
    if (this.me) this.showSelf({ reading });
    this.remember();
    // keepalive: the page may go to the background at this very moment, because the Bible opens.
    fetch('/api/reading', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', 'X-Beroea': '1' },
      body: JSON.stringify(day ? { day: day.id } : { label, minutes }),
    }).catch(() => {});
  }

  stop() {
    this.running = null;
    if (this.me) this.showSelf({ reading: null });
    this.remember();
    api('reading', { method: 'DELETE' }).catch(() => {});
  }

  // ---- Live connection ------------------------------------------------------------------------------

  private socket: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | undefined;
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  private reconnectMs = 1000;
  private pongAt = 0;
  private hadConnection = false;

  connect() {
    if (this.phase !== 'ready' || !navigator.onLine) return;
    if (this.socket && this.socket.readyState <= WebSocket.OPEN) {
      if (this.socket.readyState === WebSocket.OPEN) this.ping();
      return;
    }
    clearTimeout(this.reconnectTimer);
    let ws: WebSocket;
    try {
      ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/live`);
    } catch {
      // Not allowed here: the page still hears of changes whenever it asks.
      return;
    }
    this.socket = ws;
    ws.onopen = () => {
      this.live = true;
      this.reconnectMs = 1000;
      this.pongAt = Date.now();
      // Whatever happened while it was cut off.
      if (this.hadConnection) void this.refresh();
      this.hadConnection = true;
      clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this.ping(), 45_000);
    };
    ws.onmessage = (e) => {
      if (e.data === 'pong') return void (this.pongAt = Date.now());
      try {
        this.receive(JSON.parse(e.data as string) as LiveMessage);
      } catch {
        // Not understood, for example from a newer version of the server: then ask for everything.
        this.refreshSoon();
      }
    };
    ws.onclose = (e) => {
      if (this.socket !== ws) return;
      this.socket = null;
      this.live = false;
      clearInterval(this.pingTimer);
      if (e.code === 4001) return void this.refresh();
      if (this.phase !== 'ready') return;
      this.reconnectTimer = setTimeout(() => document.visibilityState === 'visible' && this.connect(), this.reconnectMs * (0.7 + Math.random() * 0.6));
      this.reconnectMs = Math.min(60_000, this.reconnectMs * 2);
    };
  }

  private ping() {
    const ws = this.socket;
    if (ws?.readyState !== WebSocket.OPEN) return;
    const asked = Date.now();
    ws.send('ping');
    // No answer: the connection is dead, though the browser has not noticed.
    setTimeout(() => this.socket === ws && this.pongAt < asked && ws.close(), 5000);
  }

  disconnect() {
    clearTimeout(this.reconnectTimer);
    clearInterval(this.pingTimer);
    const ws = this.socket;
    this.socket = null;
    this.live = false;
    this.hadConnection = false;
    ws?.close();
  }

  private syncTimer: ReturnType<typeof setTimeout> | undefined;
  private refreshSoon() {
    clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => void this.refresh(), 150 + Math.random() * 350);
  }

  private receive(m: LiveMessage) {
    switch (m.t) {
      case 'hello':
        return serverVersion(m.v);
      case 'tick': {
        if (m.user === this.me?.id) {
          const ticks = new Map(this.ticks);
          let changed = false;
          for (const t of m.ticks) {
            if (t[2] <= (ticks.get(t[0])?.[2] ?? 0)) continue;
            ticks.set(t[0], t);
            changed = true;
          }
          // The echo of what was ticked here is no news.
          if (changed) {
            this.ticks = ticks;
            this.heard++;
          }
          this.remember();
          return;
        }
        this.heard++;
        this.updateMember(m.user, (x) => {
          const days = unpackDays(x.bits);
          for (const [day, done] of m.ticks) if (done) days.add(day);
          else days.delete(day);
          const read = m.ticks.some((t) => t[1] === 1);
          return { ...x, bits: packDays(days), ...(read ? { last: m.last, lastOn: m.ticks.at(-1)![3] } : {}) };
        });
        this.remember();
        return;
      }
      case 'reading': {
        // The server's clock ends it, whatever this device thinks what time it is.
        if (m.user !== this.me?.id || m.reading || this.running) this.heard++;
        if (m.user === this.me?.id) this.running = m.reading;
        this.updateMember(m.user, (x) => ({ ...x, reading: m.reading }));
        return;
      }
      case 'bye':
        return void this.refresh();
      case 'sync':
        this.heard++;
        this.refreshSoon();
    }
  }
}

export const store = new Store();

// ---- Questions the views ask -------------------------------------------------------------------------

/** Someone's reading, if it is not over yet. */
export const readingOf = (m: Member): Reading | null => (m.reading && m.reading.until > clock.real ? m.reading : null);

/** Readings of earlier months that were left open. */
export const openBefore = (): PlanDay[] => {
  const t = today();
  return DAYS.filter((d) => d.month >= store.prefs.startMonth && d.month < t.month && !store.done.has(d.id));
};
/** Open readings of this month up to yesterday. */
export const openThisMonth = (): PlanDay[] => {
  const t = today();
  return DAYS.filter((d) => d.month >= store.prefs.startMonth && d.month === t.month && d.d < t.d && !store.done.has(d.id));
};
/** The next reading that is still open, from today on. */
export const nextReading = (): PlanDay | undefined => {
  const t = today();
  return DAYS.find((d) => d.id >= Math.max(0, t.month) * 15 + (t.month < 0 ? 0 : Math.min(t.d, 16) - 1) && !store.done.has(d.id));
};
/** Where today stands in the plan of someone from the group, who may have begun in another month. */
export const todayOf = (m: Member): DayInfo => {
  const t = today();
  return planAt(m.start ?? planStart(), t.year, t.m, t.d);
};
/** Readings due so far for someone whose first counting month is `startMonth`. */
export const dueFor = (startMonth: number, due = today().due): number => Math.max(0, due - startMonth * 15);

