CREATE TABLE sessions (
  code TEXT PRIMARY KEY,
  created INTEGER NOT NULL,
  started INTEGER,
  ended INTEGER
);

CREATE TABLE teams (
  session TEXT NOT NULL REFERENCES sessions(code) ON DELETE CASCADE,
  seat INTEGER NOT NULL,
  ticket TEXT NOT NULL,
  name TEXT COLLATE NOCASE,
  auth TEXT UNIQUE,
  puzzles TEXT NOT NULL,
  solved INTEGER NOT NULL DEFAULT 0 CHECK (solved BETWEEN 0 AND 6),
  hints INTEGER NOT NULL DEFAULT 0,
  misses INTEGER NOT NULL DEFAULT 0,
  blocked INTEGER NOT NULL DEFAULT 0,
  finished INTEGER,
  revision INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (session, seat),
  UNIQUE (session, ticket),
  UNIQUE (session, name)
);

CREATE TABLE teachers (auth TEXT PRIMARY KEY, expires INTEGER NOT NULL);

