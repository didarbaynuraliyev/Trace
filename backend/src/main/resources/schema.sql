CREATE TABLE IF NOT EXISTS progress (
    slug            TEXT PRIMARY KEY,
    status          TEXT    NOT NULL DEFAULT 'new',
    code            TEXT,
    notes           TEXT,
    hints_revealed  INTEGER NOT NULL DEFAULT 0,
    solution_viewed INTEGER NOT NULL DEFAULT 0,
    solved_clean    INTEGER NOT NULL DEFAULT 0,
    time_spent_sec  INTEGER NOT NULL DEFAULT 0,
    first_solved_at TEXT,
    updated_at      TEXT
);

CREATE TABLE IF NOT EXISTS attempts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    slug       TEXT NOT NULL,
    status     TEXT NOT NULL,
    passed     INTEGER,
    total      INTEGER,
    runtime_ms REAL,
    code       TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS attempts_by_slug ON attempts (slug, created_at);
