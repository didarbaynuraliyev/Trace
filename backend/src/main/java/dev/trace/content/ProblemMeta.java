package dev.trace.content;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ProblemMeta(
        String pattern,
        Complexity complexity,
        Signature signature,
        String kind,
        Roundtrip roundtrip,
        String compare,
        List<String> supportClasses,
        Long timeLimitMs) {

    public record Complexity(String time, String space) {
    }

    public record Signature(String method, List<Param> params, String returns) {
    }

    public record Param(String name, String type) {
    }

    public record Roundtrip(Signature signature) {
    }
}
