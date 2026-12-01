package dev.trace.progress;

import lombok.With;

@With
public record ProgressRecord(
        String userId,
        String slug,
        String status,
        String code,
        String notes,
        int hintsRevealed,
        boolean solutionViewed,
        boolean solvedClean,
        long timeSpentSec,
        String firstSolvedAt,
        String updatedAt) {

    public static final String NEW = "new";
    public static final String ATTEMPTED = "attempted";
    public static final String SOLVED = "solved";

    public static ProgressRecord empty(String userId, String slug) {
        return new ProgressRecord(userId, slug, NEW, null, null, 0, false, false, 0, null, null);
    }

    public boolean isSolved() {
        return SOLVED.equals(status);
    }
}
