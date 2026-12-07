package dev.trace.progress;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class AttemptRepository {
    private final JdbcClient jdbc;

    public void insert(AttemptRecord attempt) {
        jdbc.sql("""
                        INSERT INTO attempts (user_id, slug, language, status, passed, total, runtime_ms, code, created_at)
                        VALUES (:userId, :slug, :language, :status, :passed, :total, :runtimeMs, :code, :createdAt)
                        """)
                .paramSource(attempt)
                .update();
    }

    public List<AttemptRecord> findLatest(String userId, String slug, String language, int limit) {
        return jdbc.sql("""
                        SELECT * FROM attempts WHERE user_id = :userId AND slug = :slug AND language = :language
                        ORDER BY id DESC LIMIT :limit
                        """)
                .param("userId", userId)
                .param("slug", slug)
                .param("language", language)
                .param("limit", limit)
                .query(AttemptRecord.class)
                .list();
    }
}
