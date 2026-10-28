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
                        INSERT INTO attempts (slug, status, passed, total, runtime_ms, code, created_at)
                        VALUES (:slug, :status, :passed, :total, :runtimeMs, :code, :createdAt)
                        """)
                .paramSource(attempt)
                .update();
    }

    public List<AttemptRecord> findLatest(String slug, int limit) {
        return jdbc.sql("SELECT * FROM attempts WHERE slug = :slug ORDER BY id DESC LIMIT :limit")
                .param("slug", slug)
                .param("limit", limit)
                .query(AttemptRecord.class)
                .list();
    }
}
