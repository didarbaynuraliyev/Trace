package dev.trace.progress;

import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class ProgressRepository {
    private static final String EDIT = """
            INSERT INTO progress (user_id, slug, language, code, notes, hints_revealed, solution_viewed, time_spent_sec, updated_at)
            VALUES (:userId, :slug, :language, :code, :notes, :hintsRevealed, :solutionViewed, :addSeconds, :at)
            ON CONFLICT (user_id, slug, language) DO UPDATE SET
                code = COALESCE(excluded.code, progress.code),
                notes = COALESCE(excluded.notes, progress.notes),
                hints_revealed = MAX(progress.hints_revealed, excluded.hints_revealed),
                solution_viewed = MAX(progress.solution_viewed, excluded.solution_viewed),
                time_spent_sec = progress.time_spent_sec + excluded.time_spent_sec,
                updated_at = excluded.updated_at
            """;
    private static final String RUN = """
            INSERT INTO progress (user_id, slug, language, status, code, updated_at)
            VALUES (:userId, :slug, :language, 'attempted', :code, :at)
            ON CONFLICT (user_id, slug, language) DO UPDATE SET
                status = CASE WHEN progress.status = 'solved' THEN 'solved' ELSE 'attempted' END,
                code = excluded.code,
                updated_at = excluded.updated_at
            """;
    private static final String SUBMISSION = """
            INSERT INTO progress (user_id, slug, language, status, code, solved_clean, first_solved_at, updated_at)
            VALUES (:userId, :slug, :language, :status, :code, :status = 'solved', CASE WHEN :status = 'solved' THEN :at END, :at)
            ON CONFLICT (user_id, slug, language) DO UPDATE SET
                status = CASE WHEN progress.status = 'solved' THEN 'solved' ELSE excluded.status END,
                solved_clean = MAX(progress.solved_clean, progress.status <> 'solved' AND excluded.status = 'solved'
                        AND progress.hints_revealed = 0 AND progress.solution_viewed = 0),
                first_solved_at = COALESCE(progress.first_solved_at, excluded.first_solved_at),
                code = excluded.code,
                updated_at = excluded.updated_at
            """;

    private final JdbcClient jdbc;

    public Optional<ProgressRecord> find(String userId, String slug, String language) {
        return jdbc.sql("SELECT * FROM progress WHERE user_id = :userId AND slug = :slug AND language = :language")
                .param("userId", userId)
                .param("slug", slug)
                .param("language", language)
                .query(ProgressRecord.class)
                .optional();
    }

    public List<ProgressRecord> findAll(String userId, String language) {
        return jdbc.sql("SELECT * FROM progress WHERE user_id = :userId AND language = :language")
                .param("userId", userId)
                .param("language", language)
                .query(ProgressRecord.class)
                .list();
    }

    public void edit(ProgressEdit edit) {
        jdbc.sql(EDIT).paramSource(edit).update();
    }

    public void recordRun(String userId, String slug, String language, String code, String at) {
        jdbc.sql(RUN)
                .param("userId", userId)
                .param("slug", slug)
                .param("language", language)
                .param("code", code)
                .param("at", at)
                .update();
    }

    public void recordSubmission(String userId, String slug, String language, String status, String code, String at) {
        jdbc.sql(SUBMISSION)
                .param("userId", userId)
                .param("slug", slug)
                .param("language", language)
                .param("status", status)
                .param("code", code)
                .param("at", at)
                .update();
    }
}
