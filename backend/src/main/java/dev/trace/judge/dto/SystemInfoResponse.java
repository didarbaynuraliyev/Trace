package dev.trace.judge.dto;

import java.util.List;

public record SystemInfoResponse(String runner, String javaVersion, List<String> languages) {
}
