-- Further texts that whoever runs the app may store here and open for single accounts. None come with the app.
-- Long ones and pictures are cut into parts, because a statement is limited to 100 kB. Pictures are base64.
CREATE TABLE library (
  id TEXT NOT NULL,
  part INTEGER NOT NULL,
  type TEXT NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (id, part)
);
ALTER TABLE users ADD COLUMN library INTEGER NOT NULL DEFAULT 0;
