package dev.trace.progress.dto;

public record ProgressUpdateRequest(
        String code,
        String notes,
        Integer hintsRevealed,
        Boolean solutionViewed,
        Integer addSeconds) {
}
