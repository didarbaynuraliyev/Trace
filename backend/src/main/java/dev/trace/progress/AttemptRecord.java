package dev.trace.progress;

public record AttemptRecord(
        long id,
        String userId,
        String slug,
        String status,
        Integer passed,
        Integer total,
        Double runtimeMs,
        String code,
        String createdAt) {
}
