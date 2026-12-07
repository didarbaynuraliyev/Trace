package dev.trace.progress;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.sql.init.dependency.DependsOnDatabaseInitialization;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Component
@DependsOnDatabaseInitialization
@RequiredArgsConstructor
public class ProgressLanguageMigration {
    private static final String HAS_LANGUAGE = "SELECT COUNT(*) FROM pragma_table_info(:table) WHERE name = 'language'";
    private static final String SET_ASIDE = "ALTER TABLE progress RENAME TO progress_before_languages";
    private static final String CREATE = """
            CREATE TABLE progress (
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
            )
            """;
    private static final String COPY = """
            INSERT INTO progress (user_id, slug, language, status, code, notes, hints_revealed, solution_viewed, solved_clean,
                                  time_spent_sec, first_solved_at, updated_at)
            SELECT user_id, slug, 'java', status, code, notes, hints_revealed, solution_viewed, solved_clean,
                   time_spent_sec, first_solved_at, updated_at
            FROM progress_before_languages
            """;
    private static final String DROP_OLD = "DROP TABLE progress_before_languages";
    private static final String ADD_TO_ATTEMPTS = "ALTER TABLE attempts ADD COLUMN language TEXT NOT NULL DEFAULT 'java'";

    private final JdbcClient jdbc;
    private final TransactionTemplate transactions;

    @PostConstruct
    public void migrate() {
        transactions.executeWithoutResult(status -> {
            if (!hasLanguage("progress")) moveProgressToJava();
            if (!hasLanguage("attempts")) {
                jdbc.sql(ADD_TO_ATTEMPTS).update();
                log.info("Marked every earlier submission as Java");
            }
        });
    }

    private void moveProgressToJava() {
        jdbc.sql(SET_ASIDE).update();
        jdbc.sql(CREATE).update();
        int rows = jdbc.sql(COPY).update();
        jdbc.sql(DROP_OLD).update();
        log.info("Kept {} saved problems as Java progress now that progress is saved per language", rows);
    }

    private boolean hasLanguage(String table) {
        return jdbc.sql(HAS_LANGUAGE).param("table", table).query(Long.class).single() > 0;
    }
}
