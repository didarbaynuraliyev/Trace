package dev.trace.progress;

public record SubmissionOutcome(String status, Integer passed, Integer total, Double runtimeMs) {

    public boolean accepted() {
        return "accepted".equals(status);
    }
}
