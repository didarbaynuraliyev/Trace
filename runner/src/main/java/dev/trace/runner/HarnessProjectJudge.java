package dev.trace.runner;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

final class HarnessProjectJudge {
    private static final Logger log = LoggerFactory.getLogger(HarnessProjectJudge.class);
    private static final long RUN_LIMIT_MS = 20_000;
    private static final long STARTUP_MS = 5_000;
    private static final long DEFAULT_LIMIT_MS = 2000;
    private static final int LOG_TAIL = 4_000;

    private final Path job;
    private final Language language;
    private final String mode;
    private final long limitMs;

    private record Run(boolean finished, int exitCode, double millis) {
    }

    private record Events(List<Map<String, Object>> reports, List<Map<String, Object>> compileErrors,
                          Map<String, Object> running, long total, boolean done, String internal) {
    }

    private HarnessProjectJudge(Path job, Map<String, Object> spec, Language language) {
        this.job = job;
        this.language = language;
        this.mode = Jobs.text(spec.get("mode"), "run");
        this.limitMs = language.scale(Jobs.number(spec.get("timeLimitMs"), DEFAULT_LIMIT_MS));
    }

    static Judge.Outcome run(Path job, Map<String, Object> spec, Language language) throws Exception {
        return new HarnessProjectJudge(job, spec, language).judge();
    }

    private Judge.Outcome judge() throws Exception {
        Path events = job.resolve("work/events.jsonl");
        Files.createDirectories(events.getParent());
        Run run = execute(events);
        Events seen = read(events);
        if (!seen.compileErrors().isEmpty()) return new Judge.Outcome(Results.compileError(seen.compileErrors()), false);
        if (seen.internal() != null) return new Judge.Outcome(Results.failure("internal_error", seen.internal()), false);
        if (!run.finished() && seen.running() == null && seen.reports().isEmpty()) {
            String message = "Loading the code and the tests took longer than " + RUN_LIMIT_MS / 1000 + " s";
            return new Judge.Outcome(Results.failure("time_limit", message), true);
        }
        List<Map<String, Object>> reports = new ArrayList<>(seen.reports());
        Map<String, Object> unfinished = unfinished(run, seen);
        if (unfinished != null) reports.add(unfinished);
        else if (!seen.done() && reports.isEmpty()) return new Judge.Outcome(Results.failure("internal_error", stoppedEarly(run)), false);
        return new Judge.Outcome(ProjectReports.summary(mode, reports, seen.total()), !run.finished());
    }

    private Run execute(Path events) throws IOException, InterruptedException {
        Map<String, Object> config = new LinkedHashMap<>(language.toolchain().limits());
        config.put("root", job.toString());
        config.put("limitMs", limitMs);
        config.put("events", events.toString());
        ProcessBuilder builder = language.toolchain().projects(job, Json.write(config));
        builder.redirectErrorStream(true).redirectOutput(job.resolve("work/projects.log").toFile());
        long start = System.nanoTime();
        Process process = builder.start();
        boolean finished = process.waitFor(RUN_LIMIT_MS + STARTUP_MS, TimeUnit.MILLISECONDS);
        if (!finished) process.destroyForcibly().waitFor(2, TimeUnit.SECONDS);
        int code = process.isAlive() ? -1 : process.exitValue();
        return new Run(finished, code, (System.nanoTime() - start) / 1e6);
    }

    private Map<String, Object> unfinished(Run run, Events seen) throws IOException {
        Map<String, Object> running = seen.running();
        if (running == null || seen.done() && run.finished()) return null;
        String status = run.finished() ? "runtime_error" : "time_limit";
        String error = run.finished() ? HarnessSubmission.stopped(language, run.exitCode(), logTail())
                : "The whole run took longer than " + RUN_LIMIT_MS / 1000 + " s, so it was stopped here";
        Map<String, Object> report = ProjectReports.report(Jobs.text(running.get("label"), "Test"),
                Jobs.text(running.get("group"), ""), Boolean.TRUE.equals(running.get("hidden")), status);
        report.put("timeMs", Results.round(Math.max(0, run.millis() - Jobs.decimal(running.get("atMs")))));
        report.put("error", error);
        return report;
    }

    private String stoppedEarly(Run run) throws IOException {
        String tail = logTail();
        log.warn("The {} test run stopped early with exit code {}: {}", language.title(), run.exitCode(), tail);
        return "The " + language.title() + " test run stopped early (exit code " + run.exitCode() + ")";
    }

    private String logTail() throws IOException {
        Path file = job.resolve("work/projects.log");
        String text = Files.exists(file) ? Files.readString(file) : "";
        return text.length() > LOG_TAIL ? text.substring(text.length() - LOG_TAIL) : text;
    }

    private static Events read(Path file) throws IOException {
        List<Map<String, Object>> reports = new ArrayList<>();
        List<Map<String, Object>> compileErrors = new ArrayList<>();
        Map<String, Object> running = null;
        long total = 0;
        boolean done = false;
        String internal = null;
        for (Map<String, Object> event : events(file)) {
            switch (Jobs.text(event.remove("event"), "")) {
                case "compile" -> compileErrors.addAll(Jobs.maps(event.get("errors")));
                case "total" -> total = Jobs.number(event.get("count"), 0);
                case "start" -> running = event;
                case "report" -> {
                    reports.add(event);
                    running = null;
                }
                case "done" -> done = true;
                case "internal" -> internal = Jobs.text(event.get("message"), "The test run failed");
                default -> log.debug("Ignoring event {}", event);
            }
        }
        return new Events(reports, compileErrors, running, total, done, internal);
    }

    private static List<Map<String, Object>> events(Path file) throws IOException {
        if (!Files.exists(file)) return List.of();
        List<Map<String, Object>> events = new ArrayList<>();
        for (String line : Files.readAllLines(file)) {
            try {
                if (!line.isBlank()) events.add(new LinkedHashMap<>(Json.parseObject(line)));
            } catch (JsonException e) {
                log.debug("Skipping a partly written event", e);
            }
        }
        return events;
    }
}
