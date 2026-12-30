// What the server and the app exchange.
import { DEFAULT_START } from './plan.ts';

/** [plan day 0–359, read 0/1, when it was set (ms), calendar date it was read on "2027-01-05"] */
export type Tick = [day: number, done: 0 | 1, at: number, on: string];

/** Something someone reads on their own in the free time from the 16th on. */
export interface OwnBook {
  id: string;
  title: string;
  /** Index of the Bible book, or null for something with a title of its own. */
  book: number | null;
  /** Chapters or sections in total. */
  total: number;
  /** How many of them are read. */
  read: number;
  /** The one offered on "Heute". */
  active: 0 | 1;
  deleted: 0 | 1;
  created: number;
  finished: number | null;
  at: number;
}

export type QuizResult = [day: number, score: number, total: number, at: number];

/** Settings that travel with the account. Device settings (theme, animations) stay on the device. */
export interface Prefs {
  tool: 'bibleserver' | 'youversion' | 'own';
  bibleserver: string;
  youversion: string;
  watchword: boolean;
  videos: boolean;
  quiz: boolean;
  /** The month in which the plan begins (see monthNumber in plan.ts). */
  start: number;
  /** First plan month that counts, for people who join a running plan. */
  startMonth: number;
  /** Steps of the getting-started list that were done or put away. */
  hints: string[];
  /** Plan month whose beginning has been announced. */
  seenMonth: number;
}

export const DEFAULT_PREFS: Prefs = {
  tool: 'bibleserver',
  bibleserver: 'LUT',
  youversion: '73',
  watchword: true,
  videos: true,
  quiz: true,
  start: DEFAULT_START,
  startMonth: 0,
  hints: [],
  seenMonth: -1,
};

export interface Notify {
  /** Someone starts reading. */
  start: 0 | 1;
  /** Someone has finished the day. */
  done: 0 | 1;
  /** Daily reminder on reading days, only when the day is still open. */
  remind: 0 | 1;
  /** "06:30" */
  remindAt: string;
  tz: string;
}

export interface Me {
  id: string;
  email: string;
  name: string;
  color: string;
  /** Id of the profile picture, see pictureUrl. */
  picture: string | null;
  emailVerified: boolean;
  pendingEmail: string | null;
  /** False: signs in with codes only. */
  password: boolean;
  /** Others see the progress. */
  share: 0 | 1;
  /** Read without anybody noticing. */
  quiet: 0 | 1;
  notify: Notify;
  created: number;
  /** Runs the app. Missing for everyone else, so nothing tells them that this exists. */
  admin?: true;
  /** Texts opened for this account (see worker/library.ts). Missing when there are none. */
  library?: Library;
}
export interface Library {
  /** Changes with every new content, so browsers may keep the old one for good. */
  v: string;
  /** What it is called, and what the menu says, where there is little room. */
  name: string;
  short: string;
}

export interface Reading {
  /** Plan day, or null for own reading. */
  day: number | null;
  /** "Hiob 15–17" */
  label: string;
  minutes: number;
  from: number;
  until: number;
}

export interface Member {
  id: string;
  name: string;
  color: string;
  picture: string | null;
  role: Role;
  joined: number;
  /** When their plan begins, null when they do not share. */
  start: number | null;
  startMonth: number;
  share: 0 | 1;
  /** Read days as bits, base64 (45 bytes). Empty when not shared. */
  bits: string;
  /** Last time something was ticked. */
  last: number | null;
  /** Last calendar date something was read. */
  lastOn: string | null;
  reading: Reading | null;
  quiz: [right: number, asked: number];
}

export type Role = 'owner' | 'member';

export interface Group {
  id: string;
  name: string;
  role: Role;
  /** Code for the invitation link. */
  invite: string;
  members: Member[];
}

export interface State {
  me: Me;
  prefs: Prefs;
  prefsAt: number;
  ticks: Tick[];
  own: OwnBook[];
  quiz: QuizResult[];
  reading: Reading | null;
  groups: Group[];
  now: number;
  version: string;
  vapid: string;
}

export interface SyncRequest {
  ticks?: Tick[];
  own?: OwnBook[];
  quiz?: QuizResult[];
  prefs?: { value: Partial<Prefs>; at: number };
}

/** Pushed over the socket to every device of everyone concerned. */
export type LiveMessage =
  | { t: 'hello'; v: string }
  | { t: 'tick'; user: string; ticks: Tick[]; last: number | null }
  | { t: 'reading'; user: string; reading: Reading | null }
  /** Something else changed (members, names, own books, settings): fetch the state again. */
  | { t: 'sync' }
  /** The session of this connection has ended. */
  | { t: 'bye' };

// ---- For whoever runs the app (worker/admin.ts, views/Admin.svelte) ----

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  verified: 0 | 1;
  color: string;
  picture: string | null;
  created: number;
  /** Last time something was ticked. */
  last: number | null;
  /** The month in which the plan begins. */
  start: number;
  library: 0 | 1;
  /** Readings done. */
  days: number;
  groups: number;
  /** Last time someone signed in with it. */
  signedIn: number | null;
}
export interface AdminUserDetail extends AdminUser {
  pendingEmail: string | null;
  password: boolean;
  consent: number;
  share: 0 | 1;
  quiet: 0 | 1;
  notify: Notify;
  prefs: Prefs;
  startMonth: number;
  read: number[];
  quiz: [right: number, asked: number];
  inGroups: { id: string; name: string; role: Role; joined: number; members: number }[];
  sessions: { created: number; expires: number; agent: string | null }[];
  pushDevices: number;
  /** The latest first: plan day, when it was ticked, date it was read on. */
  lastTicks: [day: number, at: number, on: string][];
  own: Pick<OwnBook, 'title' | 'read' | 'total' | 'active'>[];
  emailsToday: number;
  /** What the texts are called that can be opened for an account. Null when none are stored. */
  libraryName: string | null;
}
export interface AdminGroup {
  id: string;
  name: string;
  created: number;
  members: number;
  owner: string | null;
}
export interface AdminGroupDetail {
  id: string;
  name: string;
  invite: string;
  created: number;
  members: (AdminUser & { role: Role; joined: number })[];
}
export interface AdminStats {
  users: number;
  verified: number;
  newWeek: number;
  newMonth: number;
  withoutPassword: number;
  pictures: number;
  library: number;
  everRead: number;
  readWeek: number;
  readMonth: number;
  ticks: number;
  quizzes: number;
  ownBooks: number;
  groups: number;
  /** People who are in at least one group. */
  grouped: number;
  sessions: number;
  pushDevices: number;
  reminded: number;
  emails: number;
  emailLimit: number;
  libraryName: string | null;
  /** Size of the database. */
  bytes: number;
  reading: { id: string; name: string; color: string; picture: string | null; label: string; until: number }[];
  newest: AdminUser[];
}

export const LIMITS = {
  membersPerGroup: 40,
  groupsPerUser: 8,
  ownBooks: 200,
  emailsPerMonth: 2500,
  /** Part of these that only codes and forgotten passwords may use. */
  emailsKeptForPasswords: 500,
  codesPerAddressAndNetwork: 8,
  codesPerAddressAndDay: 24,
  emailsPerPersonAndDay: 8,
  /** A whole congregation may sign up from the same Wi-Fi. */
  emailsPerNetworkAndDay: 80,
  accountsPerNetworkAndDay: 50,
  changesPerPersonAndDay: 3000,
  pushDevices: 8,
  pictureBytes: 60_000,
  picturesPerPersonAndDay: 30,
};

export const pictureUrl = (id: string) => `/api/pictures/${id}`;

/** Read days as bits, 8 per byte. */
export function packDays(days: Iterable<number>): string {
  const bytes = new Uint8Array(45);
  for (const d of days) if (d >= 0 && d < 360) bytes[d >> 3] |= 1 << (d & 7);
  return btoa(String.fromCharCode(...bytes));
}
export function unpackDays(bits: string): Set<number> {
  const out = new Set<number>();
  // Nothing, or something damaged.
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(bits) || bits.length % 4) return out;
  const s = atob(bits);
  for (let i = 0; i < s.length; i++) for (let b = 0; b < 8; b++) if (s.charCodeAt(i) & (1 << b)) out.add(i * 8 + b);
  return out;
}
