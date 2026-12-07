package dev.trace.runner;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

final class TestReport {
    private static final int PREVIEW_ITEMS = 60;
    private static final Set<String> FATAL = Set.of("runtime_error", "time_limit");

    private final String status;
    private final boolean full;
    private final Map<String, Object> data = new LinkedHashMap<>();

    private TestReport(String status, Map<String, Object> test, Map<String, Object> input, boolean full) {
        this.status = status;
        this.full = full;
        data.put("label", test.getOrDefault("label", "Test"));
        data.put("hidden", Boolean.TRUE.equals(test.get("hidden")));
        data.put("status", status);
        data.put("input", shown(input));
    }

    static TestReport invalid(Map<String, Object> test, Map<String, Object> input, String message, boolean full) {
        TestReport r = new TestReport("invalid_input", test, input, full);
        r.data.put("error", message);
        return r;
    }

    static TestReport graded(String status, Map<String, Object> test, Map<String, Object> input, Object expected,
                             Object actual, Execution.Outcome out, boolean full) {
        TestReport r = new TestReport(status, test, input, full);
        r.data.put("expected", r.shown(expected));
        if (!status.equals("time_limit") && !status.equals("runtime_error")) r.data.put("actual", r.shown(actual));
        r.data.put("timeMs", Results.round(out.millis()));
        if (!out.stdout().isEmpty()) r.data.put("stdout", out.stdout());
        if (out.error() instanceof UserCodeException user) {
            r.data.put("error", user.getMessage());
            r.data.put("errorLine", user.line());
        } else if (out.error() instanceof RunnerException known) {
            r.data.put("error", known.getMessage());
        } else if (out.error() != null) {
            r.data.put("error", Results.describe(out.error()));
            r.data.put("errorLine", Results.userLine(out.error()));
        }
        return r;
    }

    TestReport note(String message) {
        data.put("error", message);
        return this;
    }

    String status() {
        return status;
    }

    boolean passed() {
        return status.equals("passed");
    }

    boolean fatal() {
        return FATAL.contains(status);
    }

    Map<String, Object> data() {
        return data;
    }

    private Object shown(Object json) {
        return full ? json : Types.preview(json, PREVIEW_ITEMS);
    }
}
