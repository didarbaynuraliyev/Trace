package dev.trace.progress;

import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class ProgressRepository {
    private static final String UPSERT = """
            INSERT INTO progress (user_id, slug, status, code, notes, hints_revealed, solution_viewed, solved_clean,
                                  time_spent_sec, first_solved_at, updated_at)
            VALUES (:userId, :slug, :status, :code, :notes, :hintsRevealed, :solutionViewed, :solvedClean,
                    :timeSpentSec, :firstSolvedAt, :updatedAt)
            ON CONFLICT (user_id, slug) DO UPDATE SET
                status = excluded.status, code = excluded.code, notes = excluded.notes,
                hints_revealed = excluded.hints_revealed, solution_viewed = excluded.solution_viewed,
                solved_clean = excluded.solved_clean, time_spent_sec = excluded.time_spent_sec,
                first_solved_at = excluded.first_solved_at, updated_at = excluded.updated_at
            """;

    private final JdbcClient jdbc;

    public Optional<ProgressRecord> find(String userId, String slug) {
        return jdbc.sql("SELECT * FROM progress WHERE user_id = :userId AND slug = :slug")
                .param("userId", userId)
                .param("slug", slug)
                .query(ProgressRecord.class)
                .optional();
    }

    public List<ProgressRecord> findAll(String userId) {
        return jdbc.sql("SELECT * FROM progress WHERE user_id = :userId")
                .param("userId", userId)
                .query(ProgressRecord.class)
                .list();
    }

    public void save(ProgressRecord record) {
        jdbc.sql(UPSERT).paramSource(record).update();
    }
}
