CREATE TABLE IF NOT EXISTS gardens (
  owner TEXT PRIMARY KEY NOT NULL,
  rev INTEGER NOT NULL CHECK(rev > 0),
  body TEXT NOT NULL,
  modified INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS usage_daily (
  owner TEXT PRIMARY KEY NOT NULL,
  day TEXT NOT NULL,
  uses INTEGER NOT NULL
);
