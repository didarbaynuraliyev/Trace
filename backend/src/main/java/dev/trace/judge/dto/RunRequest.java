package dev.trace.judge.dto;

import java.util.List;
import tools.jackson.databind.JsonNode;

public record RunRequest(String code, List<JsonNode> customInputs) {
}
