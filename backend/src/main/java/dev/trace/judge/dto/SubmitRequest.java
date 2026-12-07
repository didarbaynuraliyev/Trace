package dev.trace.judge.dto;

import java.util.Map;

public record SubmitRequest(String code, Map<String, String> files, String language) {
}
