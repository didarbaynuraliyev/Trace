package dev.trace.progress.dto;

public record ProgressResponse(
        String slug,
        String status,
        String code,
        String notes,
        int hintsRevealed,
        boolean solutionViewed,
        boolean solvedClean,
        long timeSpentSec,
        String firstSolvedAt) {
}
