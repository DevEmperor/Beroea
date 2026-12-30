-- Codes from e-mails, for signing in without a password. Every request has a ticket of its own that only the
-- browser knows that asked, so nobody can use up or void the code of somebody else.
CREATE TABLE codes (
  ticket_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE,
  -- Of ticket and code together: six digits alone would soon be guessed from their hash.
  code_hash TEXT NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,
  -- The right code was entered, but there is no account yet: name and consent are still to come.
  proven INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX codes_expiry ON codes(expires_at);
-- An empty users.pw_hash means that the account has no password.
