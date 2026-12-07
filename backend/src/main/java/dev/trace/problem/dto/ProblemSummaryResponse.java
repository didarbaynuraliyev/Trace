package dev.trace.problem.dto;

import java.util.List;

public record ProblemSummaryResponse(
        int number,
        String slug,
        String title,
        String difficulty,
        boolean available,
        int approaches,
        String status,
        boolean solvedClean,
        String updatedAt,
        String solvedAt,
        String kind,
        List<String> languages,
        boolean availableInLanguage) {
}
