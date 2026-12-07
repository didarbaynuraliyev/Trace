CREATE TABLE IF NOT EXISTS progress (
    user_id         TEXT    NOT NULL,
    slug            TEXT    NOT NULL,
    language        TEXT    NOT NULL DEFAULT 'java',
    status          TEXT    NOT NULL DEFAULT 'new',
    code            TEXT,
    notes           TEXT,
    hints_revealed  INTEGER NOT NULL DEFAULT 0,
    solution_viewed INTEGER NOT NULL DEFAULT 0,
    solved_clean    INTEGER NOT NULL DEFAULT 0,
    time_spent_sec  INTEGER NOT NULL DEFAULT 0,
    first_solved_at TEXT,
    updated_at      TEXT,
    PRIMARY KEY (user_id, slug, language)
);

CREATE TABLE IF NOT EXISTS attempts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT NOT NULL,
    slug       TEXT NOT NULL,
    status     TEXT NOT NULL,
    passed     INTEGER,
    total      INTEGER,
    runtime_ms REAL,
    code       TEXT NOT NULL,
    created_at TEXT NOT NULL,
    language   TEXT NOT NULL DEFAULT 'java'
);

CREATE INDEX IF NOT EXISTS attempts_by_user_and_slug ON attempts (user_id, slug, created_at);
