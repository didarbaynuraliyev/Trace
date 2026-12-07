package dev.trace.runner;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;

final class TraceDebugger {
    private static final int DEFAULT_MAX_STEPS = 1500;
    private static final long TIME_LIMIT_MS = 20_000;

    private TraceDebugger() {
    }

    static Map<String, Object> run(Path job) throws Exception {
        Map<String, Object> spec = Jobs.readSpec(job);
        Language language = Language.of(spec.get("language"));
        if (language != Language.JAVA) throw new UnsupportedLanguageException("Visualize my code works for Java only, not " + language.title());
        Workspace.Compiled build = Workspace.compile(job.resolve("user"), job.resolve("work/user"),
                Jobs.strings(spec.get("supportClasses")));
        if (!build.ok()) return Results.compileError(build.errors());
        String[] source = Files.readString(job.resolve("user/Solution.java")).split("\n", -1);
        int maxSteps = (int) Jobs.number(spec.get("maxSteps"), DEFAULT_MAX_STEPS);
        DebugSession session = DebugSession.launch(job, build.out());
        TraceRecorder recorder = new TraceRecorder(session.vm(), build.classNames(), source, maxSteps);
        recorder.record(System.currentTimeMillis() + TIME_LIMIT_MS);
        session.finish(recorder.stopReason() != null);
        return summary(spec, recorder, session.output(), job.resolve("work/target.json"));
    }

    private static Map<String, Object> summary(Map<String, Object> spec, TraceRecorder recorder, String output, Path target)
            throws Exception {
        Map<String, Object> outcome = Files.exists(target) ? Json.parseObject(Files.readString(target)) : Map.of();
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("status", status(recorder, outcome));
        r.put("message", recorder.stopReason());
        r.put("input", spec.get("input"));
        r.put("result", outcome.get("result"));
        r.put("error", outcome.get("error"));
        r.put("errorLine", outcome.get("errorLine"));
        r.put("stdout", output);
        r.put("steps", recorder.steps());
        return r;
    }

    private static String status(TraceRecorder recorder, Map<String, Object> outcome) {
        if (recorder.stopReason() != null) return "truncated";
        if (Boolean.TRUE.equals(outcome.get("invalidInput"))) return "invalid_input";
        if (outcome.containsKey("error")) return "runtime_error";
        return outcome.containsKey("result") ? "ok" : "internal_error";
    }
}
