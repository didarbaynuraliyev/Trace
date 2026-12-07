package dev.trace.runner;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeoutException;

final class ProjectReports {
    private static final int CAUSE_DEPTH = 8;
    private static final List<String> PASSING = List.of("passed", "skipped");

    private ProjectReports() {
    }

    static Map<String, Object> report(String label, String group, boolean hidden, String status) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("label", label);
        r.put("group", group);
        r.put("hidden", hidden);
        r.put("status", status);
        return r;
    }

    static Map<String, Object> summary(String mode, List<Map<String, Object>> reports, long planned) {
        String status = reports.stream().map(r -> Jobs.text(r.get("status"), ""))
                .filter(s -> !PASSING.contains(s)).findFirst().orElse("accepted");
        int total = (int) Math.max(planned, reports.size());
        return Results.summary(mode, status, reports, total);
    }

    static Map<String, Object> failed(Map<String, Object> report, Throwable error, long limitMs, ProjectFiles files) {
        report.put("status", status(error));
        report.put("error", message(error, limitMs));
        Map<String, Object> at = location(error, files);
        if (at != null) report.putAll(at);
        return report;
    }

    static String status(Throwable error) {
        if (error instanceof TimeoutException) return "time_limit";
        if (error instanceof AssertionError) return "wrong_answer";
        return "runtime_error";
    }

    private static String message(Throwable error, long limitMs) {
        if (error instanceof TimeoutException) return "Still running after " + limitMs + " ms, the limit for one test";
        if (error instanceof AssertionError) return error.getMessage() == null ? "Assertion failed" : error.getMessage();
        return Results.describe(error);
    }

    static Map<String, Object> location(Throwable error, ProjectFiles files) {
        List<Throwable> chain = chain(error);
        for (Throwable t : chain.reversed()) {
            Map<String, Object> at = firstFrame(t, files, true);
            if (at != null) return at;
        }
        for (Throwable t : chain) {
            Map<String, Object> at = firstFrame(t, files, false);
            if (at != null) return at;
        }
        return null;
    }

    private static Map<String, Object> firstFrame(Throwable t, ProjectFiles files, boolean editable) {
        for (StackTraceElement e : t.getStackTrace()) {
            String file = e.getFileName();
            if (file == null || e.getClassName().contains(".") || e.getLineNumber() <= 0) continue;
            if (editable ? files.editable(file) : files.visibleTest(file)) {
                Map<String, Object> at = new LinkedHashMap<>();
                at.put("errorFile", file);
                at.put("errorLine", e.getLineNumber());
                return at;
            }
        }
        return null;
    }

    private static List<Throwable> chain(Throwable error) {
        List<Throwable> chain = new ArrayList<>();
        for (Throwable t = error; t != null && chain.size() < CAUSE_DEPTH && !chain.contains(t); t = t.getCause()) {
            chain.add(t);
        }
        return chain;
    }
}
