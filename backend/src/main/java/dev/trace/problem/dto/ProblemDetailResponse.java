package dev.trace.problem.dto;

import java.util.List;
import tools.jackson.databind.JsonNode;

public record ProblemDetailResponse(
        int number,
        String slug,
        String title,
        String difficulty,
        String categoryId,
        String categoryTitle,
        String statement,
        List<Example> examples,
        String pattern,
        Complexity complexity,
        Signature signature,
        String starterCode,
        List<HintView> hints,
        Solution solution,
        Neighbor previous,
        Neighbor next,
        String kind,
        List<SourceFileView> files,
        String language,
        List<String> languages) {

    public record Example(JsonNode input, JsonNode expected, String explanation) {
    }

    public record Complexity(String time, String space) {
    }

    public record Signature(String method, List<Param> params, String returns) {
    }

    public record Param(String name, String type) {
    }

    public record HintView(String title, String body, VisualHint visual) {
    }

    public record VisualHint(int example, String until, String caption) {
    }

    public record Solution(String explanation, String code, String bestTitle, String bestWhy, List<Approach> approaches,
                           List<SourceFileView> files) {
    }

    public record SourceFileView(String name, String content, boolean editable) {
    }

    public record Approach(String id, String title, String time, String space, boolean tle, boolean oom, String verdict,
                           String explanation, String code) {
    }

    public record Neighbor(String slug, String title) {
    }
}
