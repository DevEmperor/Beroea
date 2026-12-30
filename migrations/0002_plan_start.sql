-- Everyone chooses the month in which their plan begins: year × 12 + month - 1. 24324 is January 2027.
ALTER TABLE users ADD COLUMN plan_start INTEGER NOT NULL DEFAULT 24324;
