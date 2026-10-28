package dev.trace.runner;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class Results {
    private Results() {
    }

    static Map<String, Object> compileError(List<Map<String, Object>> errors) {
        Map<String, Object> r = status("compile_error");
        Map<String, Object> first = errors.isEmpty() ? Map.of() : errors.get(0);
        r.put("message", "Line " + first.get("line") + ": " + first.get("message"));
        r.put("compileErrors", errors);
        return r;
    }

    static Map<String, Object> failure(String status, String message) {
        Map<String, Object> r = status(status);
        r.put("message", message);
        return r;
    }

    static Map<String, Object> summary(String mode, String status, List<Map<String, Object>> tests, int total) {
        Map<String, Object> r = status(status);
        r.put("mode", mode);
        r.put("passed", tests.stream().filter(t -> "passed".equals(t.get("status"))).count());
        r.put("total", total);
        r.put("runtimeMs", round(tests.stream().mapToDouble(t -> Jobs.decimal(t.get("timeMs"))).sum()));
        r.put("tests", tests);
        return r;
    }

    static String describe(Throwable t) {
        String message = t.getMessage();
        return t.getClass().getName() + (message == null ? "" : ": " + message);
    }

    static Integer userLine(Throwable t) {
        for (StackTraceElement e : t.getStackTrace()) {
            if (!e.getClassName().contains(".") && e.getLineNumber() > 0) return e.getLineNumber();
        }
        return null;
    }

    static double round(double v) {
        return Math.round(v * 100) / 100.0;
    }

    private static Map<String, Object> status(String status) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("status", status);
        return r;
    }
}
