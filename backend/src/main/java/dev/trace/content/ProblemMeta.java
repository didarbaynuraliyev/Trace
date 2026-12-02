package dev.trace.content;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;
import tools.jackson.databind.JsonNode;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ProblemMeta(
        String pattern,
        Complexity complexity,
        Signature signature,
        String kind,
        Roundtrip roundtrip,
        String compare,
        List<String> supportClasses,
        Long timeLimitMs,
        String className,
        Design design,
        String inPlace,
        JsonNode cycle,
        JsonNode nodeRefs,
        String output,
        String distinctFrom,
        List<Param> extraInputs,
        List<Approach> approaches,
        Best best,
        List<String> files) {

    public static final String DESIGN = "design";
    public static final String PROJECT = "project";
    public static final String FUNCTION = "function";

    public record Complexity(String time, String space) {
    }

    public record Signature(String method, List<Param> params, String returns) {
    }

    public record Param(String name, String type) {
    }

    public record Roundtrip(Signature signature) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Design(String className, Ctor constructor, List<Signature> methods) {
    }

    public record Ctor(List<Param> params) {
    }

    public record Approach(String id, String title, String time, String space, Boolean tle, Boolean oom, String verdict) {
    }

    public record Best(String title, String why) {
    }

    public boolean isDesign() {
        return DESIGN.equals(kind);
    }

    public boolean isProject() {
        return PROJECT.equals(kind);
    }

    public int approachCount() {
        return approaches == null ? 1 : approaches.size() + 1;
    }
}
