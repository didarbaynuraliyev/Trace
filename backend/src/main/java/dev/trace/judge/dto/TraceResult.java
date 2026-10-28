package dev.trace.judge.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;
import tools.jackson.databind.JsonNode;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TraceResult(
        String status,
        String message,
        JsonNode input,
        JsonNode result,
        String error,
        Integer errorLine,
        String stdout,
        List<JudgeResult.CompileError> compileErrors,
        JsonNode steps) {
}
