package dev.trace.judge.dto;

import java.util.List;
import java.util.Map;
import tools.jackson.databind.JsonNode;

public record RunRequest(String code, List<JsonNode> customInputs, Map<String, String> files, String language) {
}
