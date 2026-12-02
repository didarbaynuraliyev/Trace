package dev.trace.judge.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;
import tools.jackson.databind.JsonNode;

@JsonIgnoreProperties(ignoreUnknown = true)
public record JudgeResult(
        String status,
        String message,
        String mode,
        Integer passed,
        Integer total,
        Double runtimeMs,
        List<TestResult> tests,
        List<CompileError> compileErrors) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TestResult(
            String label,
            Boolean hidden,
            String status,
            JsonNode input,
            JsonNode expected,
            JsonNode actual,
            Double timeMs,
            String stdout,
            String error,
            Integer errorLine,
            String errorFile,
            String group) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CompileError(String file, Long line, Long column, String message) {
    }
}
