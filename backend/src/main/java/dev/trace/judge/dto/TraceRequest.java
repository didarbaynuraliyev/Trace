package dev.trace.judge.dto;

import tools.jackson.databind.JsonNode;

public record TraceRequest(String code, JsonNode input, String language) {
}
