package dev.trace.problem.dto;

public record ProblemSummaryResponse(
        int number,
        String slug,
        String title,
        String difficulty,
        boolean available,
        String status,
        boolean solvedClean) {
}
