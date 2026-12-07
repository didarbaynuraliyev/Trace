package dev.trace.problem.dto;

import java.util.List;

public record RoadmapResponse(String language, List<String> languages, List<CategoryResponse> categories, StatsResponse stats) {
}
