package dev.trace.progress;

public record ProgressEdit(
        String userId,
        String slug,
        String language,
        String code,
        String notes,
        int hintsRevealed,
        boolean solutionViewed,
        long addSeconds,
        String at) {
}
