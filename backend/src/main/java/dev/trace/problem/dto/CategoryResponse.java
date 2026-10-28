package dev.trace.problem.dto;

import java.util.List;

public record CategoryResponse(String id, String title, String summary, List<ProblemSummaryResponse> problems) {
}
