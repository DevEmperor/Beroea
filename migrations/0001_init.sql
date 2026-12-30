-- Accounts, groups and everything a person ticks off. Times are milliseconds since 1970.

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pending_email TEXT,
  name TEXT NOT NULL,
  pw_hash TEXT NOT NULL,
  email_verified INTEGER NOT NULL DEFAULT 0,
  -- When the person agreed that their reading is stored and shown to their groups (Art. 9 GDPR).
  consent_at INTEGER NOT NULL,
  color TEXT NOT NULL DEFAULT '#c4252d',
  share INTEGER NOT NULL DEFAULT 1,
  quiet INTEGER NOT NULL DEFAULT 0,
  n_start INTEGER NOT NULL DEFAULT 1,
  n_done INTEGER NOT NULL DEFAULT 0,
  n_remind INTEGER NOT NULL DEFAULT 0,
  remind_at TEXT NOT NULL DEFAULT '06:30',
  tz TEXT NOT NULL DEFAULT 'Europe/Berlin',
  start_month INTEGER NOT NULL DEFAULT 0,
  prefs TEXT NOT NULL DEFAULT '{}',
  prefs_at INTEGER NOT NULL DEFAULT 0,
  -- What the groups see, kept up to date with every change of `ticks` and `quiz`: showing a member
  -- then takes one row instead of up to 360.
  days TEXT NOT NULL DEFAULT '',
  last_at INTEGER,
  last_on TEXT,
  quiz_right INTEGER NOT NULL DEFAULT 0,
  quiz_asked INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX users_remind ON users(n_remind, remind_at);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  user_agent TEXT
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE INDEX sessions_expiry ON sessions(expires_at);

CREATE TABLE tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX tokens_user ON tokens(user_id);

CREATE TABLE groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  invite TEXT NOT NULL UNIQUE,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE members (
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX members_user ON members(user_id);

-- One row per person and plan day. An unticked day keeps its row, so the later change wins.
CREATE TABLE ticks (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  done INTEGER NOT NULL,
  at INTEGER NOT NULL,
  read_on TEXT NOT NULL,
  PRIMARY KEY (user_id, day)
) WITHOUT ROWID;

-- Who is reading at the moment. The server knows the end, so it does not matter whether the page is open.
CREATE TABLE readings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  day INTEGER,
  label TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  started_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  quiet INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE own_books (
  id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
) WITHOUT ROWID;

CREATE TABLE quiz (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
) WITHOUT ROWID;

CREATE TABLE push_subs (
  endpoint TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX push_user ON push_subs(user_id);

-- What was already announced on a day, so nobody is told twice.
CREATE TABLE announced (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  on_date TEXT NOT NULL,
  PRIMARY KEY (user_id, kind, on_date)
) WITHOUT ROWID;

-- "Die Losungen" of a year, fetched once from losungen.de.
CREATE TABLE watchwords (
  year INTEGER PRIMARY KEY,
  data TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);

CREATE TABLE email_quota (
  month TEXT PRIMARY KEY,
  count INTEGER NOT NULL
);

-- What one account or one network has done today (e-mails, sign-ups, saved changes). Network addresses are
-- only kept as a hash that changes every day. Rows go after two days.
CREATE TABLE counters (
  on_date TEXT NOT NULL,
  key TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (on_date, key)
) WITHOUT ROWID;
