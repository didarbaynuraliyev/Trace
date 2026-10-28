package dev.trace.problem.dto;

import java.util.List;

public record RoadmapResponse(List<CategoryResponse> categories, StatsResponse stats) {
}
