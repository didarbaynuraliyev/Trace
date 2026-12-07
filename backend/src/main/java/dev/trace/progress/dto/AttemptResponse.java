package dev.trace.progress.dto;

public record AttemptResponse(
        long id,
        String language,
        String status,
        Integer passed,
        Integer total,
        Double runtimeMs,
        String code,
        String createdAt) {
}
