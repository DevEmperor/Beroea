-- Profile pictures: small square JPEGs. Every new picture gets a new id, so browsers may keep the old one.
CREATE TABLE pictures (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  data BLOB NOT NULL
);
-- Id of the current picture, so that showing a member does not touch the table above.
ALTER TABLE users ADD COLUMN picture TEXT;
